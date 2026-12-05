//! Public booking API.
//!
//! Two ways to call it:
//! - From a patient's browser on an allowed website (e.g. sarwerbiplob.com). The request's
//!   `Origin` must be listed in an active API client's `allowed_origins`; CORS headers are added
//!   for that origin only. This is how the sarowar booking form works.
//! - Server to server with `X-API-Key` (optionally forwarding the patient IP in `X-Client-IP`).
//!
//! Either way the matching API client decides which doctor is booked.
//! Patient-facing messages are in Bangla because the website shows them directly.

use std::collections::BTreeMap;
use std::net::SocketAddr;
use std::time::Duration;

use axum::extract::rejection::JsonRejection;
use axum::extract::{ConnectInfo, FromRequestParts, Query, Request, State};
use axum::http::request::Parts;
use axum::http::{header, HeaderValue, Method, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use sqlx::MySqlPool;
use chrono::{Duration as ChronoDuration, NaiveDate, NaiveTime};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::models::{audit, insert_appointment, InsertError, NewAppointment};
use crate::slots::{is_closed, slots_for};
use crate::util::{fmt_date, fmt_time, hhmm, now_dhaka, parse_date, parse_time, request_ip, sha256_hex, today, validate_patient};
use crate::AppState;

pub fn router(state: AppState) -> Router<AppState> {
    Router::new()
        .route("/centres", get(centres))
        .route("/booked", get(booked))
        .route("/slots", get(day_slots))
        .route("/appointments", post(create))
        .layer(middleware::from_fn_with_state(state, cors))
}

/// `https://Example.com/` -> `https://example.com`
pub fn normalize_origin(s: &str) -> String {
    s.trim().trim_end_matches('/').to_ascii_lowercase()
}

/// Validates and normalizes a comma/space separated list of origins. Err names the bad entry.
pub fn parse_origins(s: &str) -> Result<String, String> {
    let mut out: Vec<String> = Vec::new();
    for part in s.split([',', ' ', '\n']).map(str::trim).filter(|p| !p.is_empty()) {
        let o = normalize_origin(part);
        let rest = o.strip_prefix("https://").or_else(|| o.strip_prefix("http://"));
        let ok = rest.is_some_and(|host| !host.is_empty() && !host.contains('/') && !host.contains('?') && !host.contains('#'));
        if !ok {
            return Err(part.to_string());
        }
        if !out.contains(&o) {
            out.push(o);
        }
    }
    Ok(out.join(","))
}

/// The active API client whose allowed origins include `origin`.
async fn client_for_origin(pool: &MySqlPool, origin: &str) -> sqlx::Result<Option<(i64, i64)>> {
    let origin = normalize_origin(origin);
    let rows: Vec<(i64, i64, String)> =
        sqlx::query_as("SELECT id, doctor_id, allowed_origins FROM api_clients WHERE is_active = 1 AND allowed_origins <> ''")
            .fetch_all(pool)
            .await?;
    Ok(rows.into_iter().find(|(_, _, list)| list.split(',').any(|o| o == origin)).map(|(id, doctor, _)| (id, doctor)))
}

/// CORS for allowed websites only: answers preflight requests and tags responses for that origin.
async fn cors(State(st): State<AppState>, req: Request, next: Next) -> Response {
    let origin = req.headers().get(header::ORIGIN).and_then(|v| v.to_str().ok()).map(str::to_string);
    let allowed = match &origin {
        Some(o) => client_for_origin(&st.pool, o).await.ok().flatten().is_some(),
        None => false,
    };
    let mut resp = if req.method() == Method::OPTIONS {
        StatusCode::NO_CONTENT.into_response()
    } else {
        next.run(req).await
    };
    let h = resp.headers_mut();
    h.insert(header::VARY, HeaderValue::from_static("Origin"));
    if let (true, Some(o)) = (allowed, origin) {
        if let Ok(v) = HeaderValue::from_str(&o) {
            h.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, v);
            h.insert(header::ACCESS_CONTROL_ALLOW_METHODS, HeaderValue::from_static("GET, POST"));
            h.insert(header::ACCESS_CONTROL_ALLOW_HEADERS, HeaderValue::from_static("Content-Type"));
            h.insert(header::ACCESS_CONTROL_MAX_AGE, HeaderValue::from_static("600"));
        }
    }
    resp
}

pub struct ApiError {
    status: StatusCode,
    code: &'static str,
    message: String,
}

impl ApiError {
    fn new(status: StatusCode, code: &'static str, message: impl Into<String>) -> Self {
        Self { status, code, message: message.into() }
    }

    fn invalid(message: impl Into<String>) -> Self {
        Self::new(StatusCode::UNPROCESSABLE_ENTITY, "invalid", message)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.status, Json(json!({ "status": "error", "code": self.code, "message": self.message }))).into_response()
    }
}

impl From<sqlx::Error> for ApiError {
    fn from(e: sqlx::Error) -> Self {
        tracing::error!("api database error: {e}");
        Self::new(
            StatusCode::INTERNAL_SERVER_ERROR,
            "server_error",
            "সার্ভারে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
        )
    }
}

pub struct ApiClient {
    pub id: i64,
    pub doctor_id: i64,
    /// The patient's IP (from Nginx for browser calls, `X-Client-IP` for key calls).
    pub client_ip: String,
}

impl FromRequestParts<AppState> for ApiClient {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, st: &AppState) -> Result<Self, ApiError> {
        let unauthorized = || {
            ApiError::new(StatusCode::UNAUTHORIZED, "unauthorized", "অনলাইন বুকিং সাময়িকভাবে বন্ধ আছে। অনুগ্রহ করে হটলাইনে কল করুন।")
        };
        let peer = parts.extensions.get::<ConnectInfo<SocketAddr>>().map(|c| c.0);
        let real_ip = request_ip(&parts.headers, peer, st.cfg.trust_proxy);
        let key = parts.headers.get("x-api-key").and_then(|v| v.to_str().ok()).map(str::trim).unwrap_or("");

        let (id, doctor_id, client_ip) = if !key.is_empty() {
            let row: Option<(i64, i64)> =
                sqlx::query_as("SELECT id, doctor_id FROM api_clients WHERE key_hash = ? AND is_active = 1")
                    .bind(sha256_hex(key))
                    .fetch_optional(&st.pool)
                    .await?;
            let (id, doctor_id) = row.ok_or_else(unauthorized)?;
            let forwarded: String = parts
                .headers
                .get("x-client-ip")
                .and_then(|v| v.to_str().ok())
                .map(|s| s.trim().chars().take(45).collect())
                .unwrap_or_default();
            (id, doctor_id, if forwarded.is_empty() { real_ip } else { forwarded })
        } else {
            let origin = parts.headers.get(header::ORIGIN).and_then(|v| v.to_str().ok()).ok_or_else(unauthorized)?;
            let (id, doctor_id) = client_for_origin(&st.pool, origin).await?.ok_or_else(unauthorized)?;
            (id, doctor_id, real_ip)
        };

        if !st.limiter.allow(&format!("api:{id}"), 600, Duration::from_secs(60)) {
            return Err(ApiError::new(StatusCode::TOO_MANY_REQUESTS, "rate_limited", "Too many requests."));
        }
        sqlx::query("UPDATE api_clients SET last_used_at = UTC_TIMESTAMP() WHERE id = ?").bind(id).execute(&st.pool).await?;
        Ok(Self { id, doctor_id, client_ip })
    }
}

async fn centre_id(st: &AppState, code: &str) -> Result<i64, ApiError> {
    let id: Option<i64> = sqlx::query_scalar("SELECT id FROM centres WHERE code = ? AND is_active = 1")
        .bind(code.trim())
        .fetch_optional(&st.pool)
        .await?;
    id.ok_or_else(|| ApiError::invalid("সেন্টার পাওয়া যায়নি।"))
}

async fn centres(State(st): State<AppState>, client: ApiClient) -> Result<Json<Value>, ApiError> {
    let rows: Vec<(String, String, String, String)> = sqlx::query_as(
        "SELECT DISTINCT c.code, c.name, c.address, c.phone FROM centres c \
         JOIN schedules s ON s.centre_id = c.id AND s.is_active = 1 AND s.doctor_id = ? \
         WHERE c.is_active = 1 ORDER BY c.code",
    )
    .bind(client.doctor_id)
    .fetch_all(&st.pool)
    .await?;
    let list: Vec<Value> =
        rows.into_iter().map(|(code, name, address, phone)| json!({"code": code, "name": name, "address": address, "phone": phone})).collect();
    Ok(Json(json!({ "status": "success", "centres": list })))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct RangeQuery {
    centre: String,
    from: String,
    to: String,
}

/// Booked times per date for the doctor, plus closed dates for the centre.
/// A doctor booked at one centre is also unavailable at the same time at any other centre.
async fn booked(State(st): State<AppState>, client: ApiClient, Query(q): Query<RangeQuery>) -> Result<Json<Value>, ApiError> {
    let centre = centre_id(&st, &q.centre).await?;
    let from = parse_date(&q.from).ok_or_else(|| ApiError::invalid("from must be YYYY-MM-DD"))?;
    let to = parse_date(&q.to).ok_or_else(|| ApiError::invalid("to must be YYYY-MM-DD"))?;
    if to < from || (to - from).num_days() > 120 {
        return Err(ApiError::invalid("Date range must be 0 to 120 days."));
    }
    let rows: Vec<(NaiveDate, NaiveTime)> = sqlx::query_as(
        "SELECT appointment_date, appointment_time FROM appointments \
         WHERE doctor_id = ? AND appointment_date BETWEEN ? AND ? AND status <> 'cancelled' \
         ORDER BY appointment_date, appointment_time",
    )
    .bind(client.doctor_id)
    .bind(from)
    .bind(to)
    .fetch_all(&st.pool)
    .await?;
    let mut booked: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for (d, t) in rows {
        booked.entry(d.format("%Y-%m-%d").to_string()).or_default().push(hhmm(t));
    }
    let closed: Vec<NaiveDate> = sqlx::query_scalar(
        "SELECT DISTINCT closed_on FROM closed_dates WHERE closed_on BETWEEN ? AND ? \
         AND (centre_id IS NULL OR centre_id = ?) AND (doctor_id IS NULL OR doctor_id = ?) ORDER BY closed_on",
    )
    .bind(from)
    .bind(to)
    .bind(centre)
    .bind(client.doctor_id)
    .fetch_all(&st.pool)
    .await?;
    let closed: Vec<String> = closed.iter().map(|d| d.format("%Y-%m-%d").to_string()).collect();
    Ok(Json(json!({ "status": "success", "booked": booked, "closed": closed })))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct DayQuery {
    centre: String,
    date: String,
}

/// Every slot of one day with availability.
async fn day_slots(State(st): State<AppState>, client: ApiClient, Query(q): Query<DayQuery>) -> Result<Json<Value>, ApiError> {
    let centre = centre_id(&st, &q.centre).await?;
    let date = parse_date(&q.date).ok_or_else(|| ApiError::invalid("date must be YYYY-MM-DD"))?;
    let times = slots_for(&st.pool, client.doctor_id, centre, date).await?;
    let taken: Vec<NaiveTime> = sqlx::query_scalar(
        "SELECT appointment_time FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND status <> 'cancelled'",
    )
    .bind(client.doctor_id)
    .bind(date)
    .fetch_all(&st.pool)
    .await?;
    let now = now_dhaka();
    let slots: Vec<Value> = times
        .iter()
        .map(|t| {
            let past = date.and_time(*t) <= now;
            json!({ "time": hhmm(*t), "label": fmt_time(*t), "available": !past && !taken.contains(t) })
        })
        .collect();
    Ok(Json(json!({ "status": "success", "date": q.date, "slots": slots })))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct BookRequest {
    name: String,
    mobile: String,
    email: String,
    dob: String,
    gender: String,
    centre: String,
    date: String,
    time: String,
}

async fn create(
    State(st): State<AppState>,
    client: ApiClient,
    body: Result<Json<BookRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<Value>), ApiError> {
    let Json(req) = body.map_err(|_| ApiError::invalid("Request body must be JSON."))?;

    let ip_key = if client.client_ip.is_empty() { "unknown" } else { client.client_ip.as_str() };
    if !st.limiter.allow(&format!("book:{}:{ip_key}", client.id), 5, Duration::from_secs(600)) {
        return Err(ApiError::new(
            StatusCode::TOO_MANY_REQUESTS,
            "rate_limited",
            "অনেকবার চেষ্টা করা হয়েছে। ১০ মিনিট পর আবার চেষ্টা করুন অথবা হটলাইনে কল করুন।",
        ));
    }

    let p = validate_patient(&req.name, &req.mobile, &req.email, &req.dob, &req.gender).map_err(|e| ApiError::invalid(e.bn))?;
    let centre = centre_id(&st, &req.centre).await?;
    let date = parse_date(&req.date).ok_or_else(|| ApiError::invalid("তারিখ সঠিক নয়।"))?;
    let time = parse_time(&req.time).ok_or_else(|| ApiError::invalid("সময় নির্বাচন করুন।"))?;

    let today = today();
    if date < today || date > today + ChronoDuration::days(st.cfg.booking_window_days) {
        return Err(ApiError::invalid("এই তারিখে বুকিং নেওয়া হচ্ছে না।"));
    }
    if date.and_time(time) <= now_dhaka() {
        return Err(ApiError::invalid("এই সময়টি পার হয়ে গেছে। পরের কোনো সময় বেছে নিন।"));
    }
    if is_closed(&st.pool, client.doctor_id, centre, date).await? {
        return Err(ApiError::invalid("এই দিনে চেম্বার বন্ধ থাকবে। অন্য দিন বেছে নিন।"));
    }
    if !slots_for(&st.pool, client.doctor_id, centre, date).await?.contains(&time) {
        return Err(ApiError::invalid("এই সেন্টারে এই দিনে/সময়ে ডাক্তার বসেন না।"));
    }

    // One active booking per mobile per day, and at most 3 upcoming bookings per mobile.
    let (same_day, upcoming): (i64, i64) = sqlx::query_as(
        "SELECT CAST(COALESCE(SUM(appointment_date = ?), 0) AS SIGNED), COUNT(*) FROM appointments \
         WHERE mobile = ? AND doctor_id = ? AND status IN ('pending', 'confirmed') AND appointment_date >= ?",
    )
    .bind(date)
    .bind(&p.mobile)
    .bind(client.doctor_id)
    .bind(today)
    .fetch_one(&st.pool)
    .await?;
    if same_day > 0 {
        return Err(ApiError::new(
            StatusCode::CONFLICT,
            "duplicate",
            "এই মোবাইল নম্বরে এই দিনে আগেই একটি বুকিং আছে। পরিবর্তন করতে হটলাইনে কল করুন।",
        ));
    }
    if upcoming >= 3 {
        return Err(ApiError::new(
            StatusCode::CONFLICT,
            "too_many",
            "এই মোবাইল নম্বরে ইতিমধ্যে ৩টি বুকিং আছে। নতুন বুকিংয়ের জন্য হটলাইনে কল করুন।",
        ));
    }

    let new = NewAppointment {
        doctor_id: client.doctor_id,
        centre_id: centre,
        date,
        time,
        name: p.name,
        mobile: p.mobile,
        email: p.email,
        dob: p.dob,
        gender: p.gender,
        status: "pending",
        source: "web",
        notes: None,
        client_ip: (!client.client_ip.is_empty()).then(|| client.client_ip.clone()),
    };
    let (id, reference) = match insert_appointment(&st.pool, &new).await {
        Ok(v) => v,
        Err(InsertError::SlotTaken) => {
            return Err(ApiError::new(
                StatusCode::CONFLICT,
                "slot_taken",
                "দুঃখিত, এই সময়টি এইমাত্র অন্য কেউ বুক করেছেন। অন্য একটি সময় বেছে নিন।",
            ))
        }
        Err(InsertError::Db(e)) => return Err(e.into()),
    };
    audit(&st.pool, None, &client.client_ip, "booked_online", "appointment", Some(id), &format!("API client #{}", client.id)).await;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "status": "success",
            "reference": reference,
            "message": "আপনার বুকিং রিকোয়েস্ট জমা হয়েছে। অ্যাপয়েন্টমেন্ট নিশ্চিত করতে ক্লিনিক থেকে আপনাকে কল করা হবে।",
            "appointment": {
                "date": date.format("%Y-%m-%d").to_string(),
                "date_label": fmt_date(date),
                "time": hhmm(time),
                "time_label": fmt_time(time),
                "status": "pending"
            }
        })),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn origins() {
        assert_eq!(parse_origins("https://SarwerBiplob.com/, https://www.sarwerbiplob.com").unwrap(), "https://sarwerbiplob.com,https://www.sarwerbiplob.com");
        assert_eq!(parse_origins("").unwrap(), "");
        assert!(parse_origins("sarwerbiplob.com").is_err());
        assert!(parse_origins("https://site.com/booking").is_err());
        assert_eq!(normalize_origin("http://127.0.0.1:8099/"), "http://127.0.0.1:8099");
    }
}
