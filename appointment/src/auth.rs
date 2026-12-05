//! Login, logout and the `CurrentUser` extractor (cookie session + CSRF token).

use std::net::SocketAddr;
use std::sync::OnceLock;

use askama::Template;
use axum::extract::{ConnectInfo, Form, FromRequestParts, Query, State};
use axum::http::request::Parts;
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{Html, IntoResponse, Redirect, Response};
use chrono::NaiveDateTime;
use serde::Deserialize;

use crate::error::{AppError, AppResult};
use crate::models::audit;
use crate::util::{ct_eq, get_cookie, hash_password, is_legacy_hash, random_token, request_ip, set_cookie, sha256_hex, verify_password};
use crate::views::{LoginPage, Nav};
use crate::AppState;

pub const SESSION_COOKIE: &str = "odc_sid";
const LOGIN_CSRF_COOKIE: &str = "odc_lcsrf";
const MAX_FAILS_PER_EMAIL: i64 = 5;
const MAX_FAILS_PER_IP: i64 = 20;

#[derive(Clone)]
pub struct CurrentUser {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub role: String,
    pub doctor_id: Option<i64>,
    pub csrf: String,
    pub ip: String,
    pub token_hash: String,
    /// Website bookings created after this (UTC) are unread for this user.
    pub seen_at: NaiveDateTime,
    pub unread: i64,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct FlashQuery {
    pub msg: String,
    pub err: String,
}

fn flash_text(key: &str) -> &'static str {
    match key {
        "saved" => "Saved.",
        "created" => "Appointment created.",
        "status" => "Status updated.",
        "deleted" => "Deleted.",
        "password" => "Password changed.",
        "user" => "User created.",
        "revoked" => "API key revoked.",
        "slot_taken" => "That time slot is already booked for this doctor. Pick another time.",
        "invalid" => "Some fields are missing or invalid. Please check and try again.",
        "self" => "You cannot disable your own account.",
        "wrong_password" => "Current password is wrong.",
        "weak_password" => "New password must be at least 10 characters and both entries must match.",
        "email_taken" => "A user with that email already exists.",
        "code_taken" => "That code or slug is already used.",
        "read" => "All notifications marked as read.",
        "bad_origin" => "Website address must look like https://example.com (no path), separated by commas.",
        _ => "",
    }
}

impl CurrentUser {
    pub fn is_admin(&self) -> bool {
        self.role == "admin"
    }

    /// Admin and staff can create and edit appointments; doctors only view and change status.
    pub fn can_manage(&self) -> bool {
        self.role == "admin" || self.role == "staff"
    }

    /// Doctors only see their own appointments.
    pub fn doctor_scope(&self) -> Option<i64> {
        (self.role == "doctor").then(|| self.doctor_id.unwrap_or(-1))
    }

    pub fn require_admin(&self) -> AppResult<()> {
        if self.is_admin() { Ok(()) } else { Err(AppError::Forbidden) }
    }

    pub fn require_manage(&self) -> AppResult<()> {
        if self.can_manage() { Ok(()) } else { Err(AppError::Forbidden) }
    }

    pub fn check_csrf(&self, token: &str) -> AppResult<()> {
        if ct_eq(token, &self.csrf) { Ok(()) } else { Err(AppError::Forbidden) }
    }

    pub fn nav(&self, active: &'static str, flash: &FlashQuery) -> Nav {
        let (text, is_err) = if !flash.err.is_empty() {
            (flash_text(&flash.err), true)
        } else {
            (flash_text(&flash.msg), false)
        };
        Nav {
            initials: crate::views::initials(&self.name),
            name: self.name.clone(),
            role: self.role.clone(),
            csrf: self.csrf.clone(),
            is_admin: self.is_admin(),
            can_manage: self.can_manage(),
            active,
            flash: text.to_string(),
            flash_err: is_err,
            unread_badge: match self.unread {
                0 => String::new(),
                n if n > 99 => "99+".into(),
                n => n.to_string(),
            },
        }
    }
}

/// Website bookings in the user's scope created after `since` (UTC).
pub async fn count_new_bookings(pool: &sqlx::MySqlPool, user_doctor_scope: Option<i64>, since: NaiveDateTime) -> sqlx::Result<i64> {
    let mut qb = sqlx::QueryBuilder::<sqlx::MySql>::new("SELECT COUNT(*) FROM appointments a WHERE a.source = 'web' AND a.created_at > ");
    qb.push_bind(since);
    if let Some(d) = user_doctor_scope {
        qb.push(" AND a.doctor_id = ").push_bind(d);
    }
    qb.build_query_scalar().fetch_one(pool).await
}

#[derive(sqlx::FromRow)]
struct SessionRow {
    user_id: i64,
    csrf_token: String,
    name: String,
    email: String,
    role: String,
    doctor_id: Option<i64>,
    is_active: bool,
    seen_at: NaiveDateTime,
}

impl FromRequestParts<AppState> for CurrentUser {
    type Rejection = Response;

    async fn from_request_parts(parts: &mut Parts, st: &AppState) -> Result<Self, Self::Rejection> {
        let to_login = || Redirect::to("/login").into_response();
        let token = get_cookie(&parts.headers, SESSION_COOKIE).ok_or_else(to_login)?;
        let token_hash = sha256_hex(&token);
        let row: Option<SessionRow> = sqlx::query_as(
            "SELECT s.user_id, s.csrf_token, u.name, u.email, u.role, u.doctor_id, u.is_active, \
             COALESCE(u.notifications_seen_at, u.created_at) AS seen_at \
             FROM sessions s JOIN users u ON u.id = s.user_id \
             WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()",
        )
        .bind(&token_hash)
        .fetch_optional(&st.pool)
        .await
        .map_err(|e| AppError::from(e).into_response())?;
        let row = row.filter(|r| r.is_active).ok_or_else(to_login)?;
        let peer = parts.extensions.get::<ConnectInfo<SocketAddr>>().map(|c| c.0);
        let scope = (row.role == "doctor").then(|| row.doctor_id.unwrap_or(-1));
        let unread = count_new_bookings(&st.pool, scope, row.seen_at)
            .await
            .map_err(|e| AppError::from(e).into_response())?;
        Ok(CurrentUser {
            seen_at: row.seen_at,
            unread,
            id: row.user_id,
            name: row.name,
            email: row.email,
            role: row.role,
            doctor_id: row.doctor_id,
            csrf: row.csrf_token,
            ip: request_ip(&parts.headers, peer, st.cfg.trust_proxy),
            token_hash,
        })
    }
}

fn dummy_hash() -> &'static str {
    static HASH: OnceLock<String> = OnceLock::new();
    HASH.get_or_init(|| hash_password(&random_token(16)).unwrap_or_default())
}

fn login_response(st: &AppState, status: StatusCode, error: &str, email: &str) -> AppResult<Response> {
    let token = random_token(32);
    let page = LoginPage { csrf: token.clone(), error: error.to_string(), email: email.to_string() };
    let mut resp = (status, Html(page.render()?)).into_response();
    resp.headers_mut()
        .append(header::SET_COOKIE, set_cookie(LOGIN_CSRF_COOKIE, &token, 3600, st.cfg.cookie_secure, "Strict"));
    Ok(resp)
}

pub async fn login_page(State(st): State<AppState>, headers: HeaderMap) -> AppResult<Response> {
    if let Some(token) = get_cookie(&headers, SESSION_COOKIE) {
        let ok: Option<i64> = sqlx::query_scalar("SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()")
            .bind(sha256_hex(&token))
            .fetch_optional(&st.pool)
            .await?;
        if ok.is_some() {
            return Ok(Redirect::to("/admin").into_response());
        }
    }
    login_response(&st, StatusCode::OK, "", "")
}

#[derive(Deserialize)]
pub struct LoginForm {
    #[serde(default)]
    email: String,
    #[serde(default)]
    password: String,
    #[serde(rename = "_csrf", default)]
    csrf: String,
}

#[derive(sqlx::FromRow)]
struct LoginUser {
    id: i64,
    password_hash: String,
}

pub async fn login_submit(
    State(st): State<AppState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Form(f): Form<LoginForm>,
) -> AppResult<Response> {
    let email = f.email.trim().to_lowercase();
    let cookie_token = get_cookie(&headers, LOGIN_CSRF_COOKIE).unwrap_or_default();
    if cookie_token.is_empty() || !ct_eq(&cookie_token, &f.csrf) {
        return login_response(&st, StatusCode::BAD_REQUEST, "The form expired. Please try again.", &email);
    }
    let ip = request_ip(&headers, Some(peer), st.cfg.trust_proxy);

    let (by_email, by_ip): (i64, i64) = sqlx::query_as(
        "SELECT \
           CAST(COALESCE(SUM(email = ?), 0) AS SIGNED), CAST(COALESCE(SUM(ip = ?), 0) AS SIGNED) \
         FROM login_attempts \
         WHERE success = 0 AND created_at > UTC_TIMESTAMP() - INTERVAL 15 MINUTE AND (email = ? OR ip = ?)",
    )
    .bind(&email)
    .bind(&ip)
    .bind(&email)
    .bind(&ip)
    .fetch_one(&st.pool)
    .await?;
    if by_email >= MAX_FAILS_PER_EMAIL || by_ip >= MAX_FAILS_PER_IP {
        return login_response(
            &st,
            StatusCode::TOO_MANY_REQUESTS,
            "Too many failed attempts. Wait 15 minutes and try again.",
            &email,
        );
    }

    let user: Option<LoginUser> = sqlx::query_as("SELECT id, password_hash FROM users WHERE email = ? AND is_active = 1")
        .bind(&email)
        .fetch_optional(&st.pool)
        .await?;
    // Always run one Argon2 verification so response time does not reveal whether the email exists.
    let ok = match &user {
        Some(u) => verify_password(&f.password, &u.password_hash),
        None => {
            let _ = verify_password(&f.password, dummy_hash());
            false
        }
    };

    sqlx::query("INSERT INTO login_attempts (email, ip, success) VALUES (?, ?, ?)")
        .bind(email.chars().take(150).collect::<String>())
        .bind(&ip)
        .bind(ok)
        .execute(&st.pool)
        .await?;

    let user = match (ok, user) {
        (true, Some(u)) => u,
        _ => return login_response(&st, StatusCode::UNAUTHORIZED, "Email or password is wrong.", &email),
    };
    if is_legacy_hash(&user.password_hash) {
        sqlx::query("UPDATE users SET password_hash = ? WHERE id = ?")
            .bind(hash_password(&f.password)?)
            .bind(user.id)
            .execute(&st.pool)
            .await?;
    }

    let token = random_token(32);
    let user_agent: String = headers
        .get(header::USER_AGENT)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .chars()
        .take(255)
        .collect();
    sqlx::query(
        "INSERT INTO sessions (token_hash, user_id, csrf_token, ip, user_agent, expires_at) \
         VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL ? HOUR)",
    )
    .bind(sha256_hex(&token))
    .bind(user.id)
    .bind(random_token(32))
    .bind(&ip)
    .bind(&user_agent)
    .bind(st.cfg.session_hours)
    .execute(&st.pool)
    .await?;
    sqlx::query("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?").bind(user.id).execute(&st.pool).await?;
    sqlx::query("DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()").execute(&st.pool).await?;
    sqlx::query("DELETE FROM login_attempts WHERE created_at < UTC_TIMESTAMP() - INTERVAL 30 DAY").execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &ip, "login", "user", Some(user.id), "").await;

    let mut resp = Redirect::to("/admin").into_response();
    let h = resp.headers_mut();
    h.append(
        header::SET_COOKIE,
        set_cookie(SESSION_COOKIE, &token, st.cfg.session_hours * 3600, st.cfg.cookie_secure, "Lax"),
    );
    h.append(header::SET_COOKIE, set_cookie(LOGIN_CSRF_COOKIE, "", 0, st.cfg.cookie_secure, "Strict"));
    Ok(resp)
}

#[derive(Deserialize)]
pub struct CsrfForm {
    #[serde(rename = "_csrf", default)]
    pub csrf: String,
}

pub async fn logout(State(st): State<AppState>, user: CurrentUser, Form(f): Form<CsrfForm>) -> AppResult<Response> {
    user.check_csrf(&f.csrf)?;
    sqlx::query("DELETE FROM sessions WHERE token_hash = ?").bind(&user.token_hash).execute(&st.pool).await?;
    let mut resp = Redirect::to("/login").into_response();
    resp.headers_mut()
        .append(header::SET_COOKIE, set_cookie(SESSION_COOKIE, "", 0, st.cfg.cookie_secure, "Lax"));
    Ok(resp)
}

/// Re-export so handlers can take `Query<FlashQuery>` without importing two modules.
pub type Flash = Query<FlashQuery>;
