mod admin;
mod api;
mod auth;
mod cli;
mod config;
mod error;
mod legacy;
mod models;
mod slots;
mod util;
mod views;

use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;

use anyhow::Context;
use axum::extract::DefaultBodyLimit;
use axum::http::{header, HeaderMap, HeaderName, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Redirect, Response};
use axum::routing::{get, post};
use axum::Router;
use sqlx::mysql::MySqlPoolOptions;
use sqlx::MySqlPool;
use tower_http::set_header::SetResponseHeaderLayer;
use tracing_subscriber::EnvFilter;

use crate::config::Config;
use crate::util::RateLimiter;

#[derive(Clone)]
pub struct AppState {
    pub pool: MySqlPool,
    pub cfg: Arc<Config>,
    pub limiter: Arc<RateLimiter>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // ODC_ENV_FILE lets systemd point at /etc/odc-appointment/.env; otherwise ./.env if present.
    match std::env::var("ODC_ENV_FILE") {
        Ok(path) => {
            dotenvy::from_path(&path).with_context(|| format!("cannot read {path}"))?;
        }
        Err(_) => {
            let _ = dotenvy::dotenv();
        }
    }
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")))
        .init();

    let args: Vec<String> = std::env::args().skip(1).collect();
    let command = args.first().map(String::as_str).unwrap_or("serve");
    if matches!(command, "help" | "--help" | "-h") {
        println!("{}", cli::USAGE);
        return Ok(());
    }

    let cfg = Config::from_env()?;
    let pool = MySqlPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(10))
        .connect(&cfg.database_url)
        .await
        .context("cannot connect to the database")?;
    sqlx::migrate!("./migrations").run(&pool).await.context("database migration failed")?;

    match command {
        "serve" => serve(cfg, pool).await,
        "migrate" => {
            println!("Database is up to date.");
            Ok(())
        }
        "create-user" => cli::create_user(&pool, &args[1..]).await,
        "create-api-key" => cli::create_api_key(&pool, &args[1..]).await,
        "import-legacy" => legacy::run(&pool, &args[1..]).await,
        other => {
            eprintln!("Unknown command: {other}\n\n{}", cli::USAGE);
            std::process::exit(2);
        }
    }
}

async fn serve(cfg: Config, pool: MySqlPool) -> anyhow::Result<()> {
    let bind = cfg.bind.clone();
    let state = AppState { pool, cfg: Arc::new(cfg), limiter: Arc::new(RateLimiter::default()) };

    let app = Router::new()
        .route("/", get(|| async { Redirect::to("/admin") }))
        .route("/health", get(|| async { "ok" }))
        .route("/robots.txt", get(|| async { "User-agent: *\nDisallow: /\n" }))
        .route("/static/admin.css", get(css))
        .route("/static/admin.js", get(js))
        .route("/login", get(auth::login_page).post(auth::login_submit))
        .route("/logout", post(auth::logout))
        .route("/favicon.svg", get(favicon))
        .route("/favicon.ico", get(favicon))
        .nest("/api/v1", api::router(state.clone()))
        .nest("/admin", admin::router())
        .layer(DefaultBodyLimit::max(64 * 1024))
        .layer(header_layer(header::X_CONTENT_TYPE_OPTIONS, "nosniff"))
        .layer(header_layer(header::X_FRAME_OPTIONS, "DENY"))
        .layer(header_layer(header::REFERRER_POLICY, "same-origin"))
        .layer(header_layer(HeaderName::from_static("x-robots-tag"), "noindex, nofollow"))
        .layer(header_layer(header::CACHE_CONTROL, "no-store"))
        .layer(header_layer(
            header::CONTENT_SECURITY_POLICY,
            "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; \
             form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
        ))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(&bind).await.with_context(|| format!("cannot listen on {bind}"))?;
    tracing::info!("listening on http://{bind}");
    axum::serve(listener, app.into_make_service_with_connect_info::<SocketAddr>())
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

/// Sets a header unless the handler already set it.
fn header_layer(name: HeaderName, value: &'static str) -> SetResponseHeaderLayer<HeaderValue> {
    SetResponseHeaderLayer::if_not_present(name, HeaderValue::from_static(value))
}

const CSS: &str = include_str!("../static/admin.css");
const JS: &str = include_str!("../static/admin.js");

/// Serves an embedded asset with an ETag. `no-cache` makes the browser revalidate every time
/// (a cheap 304 when unchanged), so a new release is never mixed with a stale stylesheet.
fn asset(headers: &HeaderMap, body: &'static str, content_type: &'static str) -> Response {
    let etag = format!("\"{}\"", &util::sha256_hex(body)[..16]);
    let matches = headers.get(header::IF_NONE_MATCH).and_then(|v| v.to_str().ok()).is_some_and(|v| v == etag);
    let status = if matches { StatusCode::NOT_MODIFIED } else { StatusCode::OK };
    let mut resp = (status, if matches { "" } else { body }).into_response();
    let h = resp.headers_mut();
    h.insert(header::CONTENT_TYPE, HeaderValue::from_static(content_type));
    h.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));
    h.insert(header::ETAG, HeaderValue::from_str(&etag).expect("hex etag"));
    resp
}

async fn css(headers: HeaderMap) -> Response {
    asset(&headers, CSS, "text/css; charset=utf-8")
}

async fn js(headers: HeaderMap) -> Response {
    asset(&headers, JS, "text/javascript; charset=utf-8")
}

async fn favicon(headers: HeaderMap) -> Response {
    asset(&headers, include_str!("../static/favicon.svg"), "image/svg+xml")
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };
    #[cfg(unix)]
    let term = async {
        if let Ok(mut s) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
            s.recv().await;
        }
    };
    #[cfg(not(unix))]
    let term = std::future::pending::<()>();
    tokio::select! {
        _ = ctrl_c => {},
        _ = term => {},
    }
    tracing::info!("shutting down");
}
