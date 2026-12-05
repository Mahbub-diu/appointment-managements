//! Users, API keys (admin only) and the user's own account page.

use axum::extract::{Form, Path, State};
use axum::response::{Html, IntoResponse, Redirect, Response};
use chrono::NaiveDateTime;
use serde::Deserialize;

use crate::api::parse_origins;
use crate::auth::{CsrfForm, CurrentUser, Flash, FlashQuery};
use crate::error::{render, AppResult};
use crate::models::{self, audit, ROLES};
use crate::util::{clean_text, fmt_utc, hash_password, random_token, sha256_hex, valid_email, verify_password, MIN_PASSWORD_LEN};
use crate::views::{doctor_opts, opts, opts_with_blank, AccountPage, KeyRow, KeysPage, UserRow, UsersPage};
use crate::AppState;

fn to(path: &str, key: &str, ok: bool) -> Redirect {
    Redirect::to(&format!("{path}?{}={key}", if ok { "msg" } else { "err" }))
}

// ---------- users ----------

pub async fn page(State(st): State<AppState>, user: CurrentUser, flash: Flash) -> AppResult<Html<String>> {
    user.require_admin()?;
    let rows: Vec<(i64, String, String, String, Option<String>, bool, Option<NaiveDateTime>)> = sqlx::query_as(
        "SELECT u.id, u.name, u.email, u.role, d.name, u.is_active, u.last_login_at \
         FROM users u LEFT JOIN doctors d ON d.id = u.doctor_id ORDER BY u.is_active DESC, u.name",
    )
    .fetch_all(&st.pool)
    .await?;
    let doctors = models::doctors(&st.pool, true).await?;
    render(&UsersPage {
        nav: user.nav("users", &flash),
        users: rows
            .into_iter()
            .map(|(id, name, email, role, doctor, is_active, last)| UserRow {
                is_self: id == user.id,
                initials: crate::views::initials(&name),
                id,
                name,
                email,
                role,
                doctor: doctor.unwrap_or_default(),
                is_active,
                last_login: last.map(fmt_utc).unwrap_or_else(|| "Never".into()),
            })
            .collect(),
        roles: opts(ROLES, "staff"),
        doctors: opts_with_blank("— none —", doctors.iter().map(|d| (d.id, d.name.clone())), ""),
    })
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct UserForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    name: String,
    email: String,
    role: String,
    doctor_id: String,
    password: String,
}

pub async fn create(State(st): State<AppState>, user: CurrentUser, Form(f): Form<UserForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let name = clean_text(&f.name, 120);
    let email = f.email.trim().to_lowercase();
    let doctor_id: Option<i64> = f.doctor_id.parse().ok();
    let role_ok = ROLES.iter().any(|(r, _)| *r == f.role);
    if name.is_empty() || !valid_email(&email) || !role_ok || (f.role == "doctor" && doctor_id.is_none()) {
        return Ok(to("/admin/users", "invalid", false));
    }
    if f.password.chars().count() < MIN_PASSWORD_LEN {
        return Ok(to("/admin/users", "weak_password", false));
    }
    let hash = hash_password(&f.password)?;
    let res = sqlx::query("INSERT INTO users (name, email, password_hash, role, doctor_id) VALUES (?, ?, ?, ?, ?)")
        .bind(&name)
        .bind(&email)
        .bind(&hash)
        .bind(&f.role)
        .bind(doctor_id)
        .execute(&st.pool)
        .await;
    let id = match res {
        Ok(r) => r.last_insert_id() as i64,
        Err(e) if crate::util::is_duplicate(&e, "uq_user_email") => return Ok(to("/admin/users", "email_taken", false)),
        Err(e) => return Err(e.into()),
    };
    audit(&st.pool, Some(user.id), &user.ip, "user_created", "user", Some(id), &format!("{email} ({})", f.role)).await;
    Ok(to("/admin/users", "user", true))
}

pub async fn toggle(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<CsrfForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    if id == user.id {
        return Ok(to("/admin/users", "self", false));
    }
    sqlx::query("UPDATE users SET is_active = 1 - is_active WHERE id = ?").bind(id).execute(&st.pool).await?;
    // Log the user out everywhere when disabled (harmless when enabling).
    sqlx::query("DELETE FROM sessions WHERE user_id = ?").bind(id).execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &user.ip, "user_toggled", "user", Some(id), "").await;
    Ok(to("/admin/users", "saved", true))
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct ResetForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    password: String,
}

pub async fn reset_password(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<ResetForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    if f.password.chars().count() < MIN_PASSWORD_LEN {
        return Ok(to("/admin/users", "weak_password", false));
    }
    let hash = hash_password(&f.password)?;
    sqlx::query("UPDATE users SET password_hash = ? WHERE id = ?").bind(&hash).bind(id).execute(&st.pool).await?;
    sqlx::query("DELETE FROM sessions WHERE user_id = ?").bind(id).execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &user.ip, "password_reset", "user", Some(id), "").await;
    Ok(to("/admin/users", "password", true))
}

// ---------- API keys ----------

async fn keys_page(st: &AppState, user: &CurrentUser, flash: &FlashQuery, new_key: String) -> AppResult<Html<String>> {
    let rows: Vec<(i64, String, String, String, bool, Option<NaiveDateTime>, NaiveDateTime, String)> = sqlx::query_as(
        "SELECT k.id, k.name, k.key_prefix, d.name, k.is_active, k.last_used_at, k.created_at, k.allowed_origins \
         FROM api_clients k JOIN doctors d ON d.id = k.doctor_id ORDER BY k.is_active DESC, k.id DESC",
    )
    .fetch_all(&st.pool)
    .await?;
    let doctors = models::doctors(&st.pool, true).await?;
    render(&KeysPage {
        nav: user.nav("api", flash),
        keys: rows
            .into_iter()
            .map(|(id, name, prefix, doctor, is_active, last, created, origins)| KeyRow {
                id,
                name,
                prefix,
                doctor,
                origins: origins.replace(',', ", "),
                is_active,
                last_used: last.map(fmt_utc).unwrap_or_else(|| "Never".into()),
                created: fmt_utc(created),
            })
            .collect(),
        doctors: doctor_opts(&doctors, ""),
        new_key,
    })
}

pub async fn api_keys(State(st): State<AppState>, user: CurrentUser, flash: Flash) -> AppResult<Html<String>> {
    user.require_admin()?;
    keys_page(&st, &user, &flash, String::new()).await
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct KeyForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    name: String,
    doctor_id: String,
    origins: String,
}

/// Creates an API client. A key is always generated (shown once, only its hash is stored);
/// websites listed in `origins` can also book directly from the browser without the key.
pub async fn create_api_key(State(st): State<AppState>, user: CurrentUser, Form(f): Form<KeyForm>) -> AppResult<Response> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let name = clean_text(&f.name, 120);
    let Ok(doctor_id) = f.doctor_id.parse::<i64>() else {
        return Ok(to("/admin/api-keys", "invalid", false).into_response());
    };
    let Ok(origins) = parse_origins(&f.origins) else {
        return Ok(to("/admin/api-keys", "bad_origin", false).into_response());
    };
    if name.is_empty() {
        return Ok(to("/admin/api-keys", "invalid", false).into_response());
    }
    let (key, id) = insert_api_key(&st.pool, &name, doctor_id, &origins).await?;
    audit(&st.pool, Some(user.id), &user.ip, "api_key_created", "api_client", Some(id), &format!("{name} {origins}")).await;
    Ok(keys_page(&st, &user, &FlashQuery::default(), key).await?.into_response())
}

pub async fn insert_api_key(pool: &sqlx::MySqlPool, name: &str, doctor_id: i64, origins: &str) -> anyhow::Result<(String, i64)> {
    let key = format!("odc_{}", random_token(24));
    let prefix: String = key.chars().take(12).collect();
    let r = sqlx::query("INSERT INTO api_clients (name, key_prefix, key_hash, doctor_id, allowed_origins) VALUES (?, ?, ?, ?, ?)")
        .bind(name)
        .bind(&prefix)
        .bind(sha256_hex(&key))
        .bind(doctor_id)
        .bind(origins)
        .execute(pool)
        .await?;
    Ok((key, r.last_insert_id() as i64))
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct OriginsForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    origins: String,
}

pub async fn update_origins(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<OriginsForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let Ok(origins) = parse_origins(&f.origins) else {
        return Ok(to("/admin/api-keys", "bad_origin", false));
    };
    sqlx::query("UPDATE api_clients SET allowed_origins = ? WHERE id = ?").bind(&origins).bind(id).execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &user.ip, "api_origins_changed", "api_client", Some(id), &origins).await;
    Ok(to("/admin/api-keys", "saved", true))
}

pub async fn revoke_api_key(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<CsrfForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    sqlx::query("UPDATE api_clients SET is_active = 0 WHERE id = ?").bind(id).execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &user.ip, "api_key_revoked", "api_client", Some(id), "").await;
    Ok(to("/admin/api-keys", "revoked", true))
}

// ---------- own account ----------

pub async fn account(user: CurrentUser, flash: Flash) -> AppResult<Html<String>> {
    render(&AccountPage { nav: user.nav("account", &flash), email: user.email.clone() })
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct PasswordForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    current: String,
    new_password: String,
    confirm: String,
}

pub async fn change_password(State(st): State<AppState>, user: CurrentUser, Form(f): Form<PasswordForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    let hash: String = sqlx::query_scalar("SELECT password_hash FROM users WHERE id = ?").bind(user.id).fetch_one(&st.pool).await?;
    if !verify_password(&f.current, &hash) {
        return Ok(to("/admin/account", "wrong_password", false));
    }
    if f.new_password.chars().count() < MIN_PASSWORD_LEN || f.new_password != f.confirm {
        return Ok(to("/admin/account", "weak_password", false));
    }
    let new_hash = hash_password(&f.new_password)?;
    sqlx::query("UPDATE users SET password_hash = ? WHERE id = ?").bind(&new_hash).bind(user.id).execute(&st.pool).await?;
    // Sign out other devices, keep this session.
    sqlx::query("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?")
        .bind(user.id)
        .bind(&user.token_hash)
        .execute(&st.pool)
        .await?;
    audit(&st.pool, Some(user.id), &user.ip, "password_changed", "user", Some(user.id), "").await;
    Ok(to("/admin/account", "password", true))
}
