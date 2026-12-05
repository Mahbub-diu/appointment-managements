//! Public booking API used by the sarowar site (through its server-side proxy).
//! Every request needs `X-API-Key`; the key decides which doctor is booked.
//! Patient-facing messages are in Bangla because the site shows them directly.

use std::collections::BTreeMap;
use std::time::Duration;

use axum::extract::rejection::JsonRejection;
use axum::extract::{FromRequestParts, Query, State};
use axum::http::request::Parts;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{Duration as ChronoDuration, NaiveDate, NaiveTime};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::models::{audit, insert_appointment, InsertError, NewAppointment};
use crate::slots::{is_closed, slots_for};
use crate::util::{fmt_date, fmt_time, hhmm, now_dhaka, parse_date, parse_time, sha256_hex, today, validate_patient};
use crate::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/centres", get(centres))
        .route("/booked", get(booked))
        .route("/slots", get(day_slots))
        .route("/appointments", post(create))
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
    /// Patient IP as forwarded by the proxy in `X-Client-IP`.
    pub client_ip: String,
}

impl FromRequestParts<AppState> for ApiClient {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, st: &AppState) -> Result<Self, ApiError> {
        let unauthorized = || ApiError::new(StatusCode::UNAUTHORIZED, "unauthorized", "Invalid API key.");
        let key = parts.headers.get("x-api-key").and_then(|v| v.to_str().ok()).map(str::trim).unwrap_or("");
        if key.len() < 20 {
            return Err(unauthorized());
        }
        let row: Option<(i64, i64)> =
            sqlx::query_as("SELECT id, doctor_id FROM api_clients WHERE key_hash = ? AND is_active = 1")
                .bind(sha256_hex(key))
                .fetch_optional(&st.pool)
                .await?;
        let (id, doctor_id) = row.ok_or_else(unauthorized)?;
        if !st.limiter.allow(&format!("api:{id}"), 600, Duration::from_secs(60)) {
            return Err(ApiError::new(StatusCode::TOO_MANY_REQUESTS, "rate_limited", "Too many requests."));
        }
        sqlx::query("UPDATE api_clients SET last_used_at = UTC_TIMESTAMP() WHERE id = ?").bind(id).execute(&st.pool).await?;
        let client_ip = parts
            .headers
            .get("x-client-ip")
            .and_then(|v| v.to_str().ok())
            .map(|s| s.trim().chars().take(45).collect())
            .unwrap_or_default();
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
