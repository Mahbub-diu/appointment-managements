use chrono::{NaiveDate, NaiveDateTime, NaiveTime};
use sqlx::MySqlPool;

use crate::util::{is_duplicate, ref_code};

#[derive(sqlx::FromRow, Clone)]
pub struct Centre {
    pub id: i64,
    pub code: String,
    pub name: String,
    pub address: String,
    pub phone: String,
    pub sort_order: i32,
    pub is_active: bool,
}

#[derive(sqlx::FromRow, Clone)]
pub struct Doctor {
    pub id: i64,
    pub name: String,
    pub slug: String,
    pub title: String,
    pub is_active: bool,
}

#[derive(sqlx::FromRow, Clone)]
pub struct Appointment {
    pub id: i64,
    pub ref_code: String,
    pub doctor_id: i64,
    pub centre_id: i64,
    pub appointment_date: NaiveDate,
    pub appointment_time: NaiveTime,
    pub patient_name: String,
    pub mobile: String,
    pub email: Option<String>,
    pub dob: Option<NaiveDate>,
    pub gender: String,
    pub status: String,
    pub source: String,
    pub notes: Option<String>,
    pub created_at: NaiveDateTime,
    pub centre_name: String,
    pub doctor_name: String,
}

/// Columns for `Appointment`; callers append `WHERE ...`.
pub const APPT_SELECT: &str = "SELECT a.id, a.ref_code, a.doctor_id, a.centre_id, a.appointment_date, a.appointment_time, \
     a.patient_name, a.mobile, a.email, a.dob, a.gender, a.status, a.source, a.notes, a.created_at, \
     c.name AS centre_name, d.name AS doctor_name \
     FROM appointments a JOIN centres c ON c.id = a.centre_id JOIN doctors d ON d.id = a.doctor_id";

pub const STATUSES: [(&str, &str); 5] = [
    ("pending", "Pending"),
    ("confirmed", "Confirmed"),
    ("completed", "Visited"),
    ("no_show", "No-show"),
    ("cancelled", "Cancelled"),
];

pub fn status_label(s: &str) -> &'static str {
    STATUSES.iter().find(|(k, _)| *k == s).map(|(_, l)| *l).unwrap_or("Unknown")
}

pub fn is_status(s: &str) -> bool {
    STATUSES.iter().any(|(k, _)| *k == s)
}

pub const ROLES: [(&str, &str); 3] = [("admin", "Admin"), ("staff", "Staff"), ("doctor", "Doctor")];

pub const GENDERS: [(&str, &str); 3] = [("male", "Male"), ("female", "Female"), ("other", "Other")];

pub async fn centres(pool: &MySqlPool, active_only: bool) -> sqlx::Result<Vec<Centre>> {
    let sql = if active_only {
        "SELECT id, code, name, address, phone, sort_order, is_active FROM centres WHERE is_active = 1 ORDER BY sort_order, name"
    } else {
        "SELECT id, code, name, address, phone, sort_order, is_active FROM centres ORDER BY sort_order, name"
    };
    sqlx::query_as(sql).fetch_all(pool).await
}

pub async fn doctors(pool: &MySqlPool, active_only: bool) -> sqlx::Result<Vec<Doctor>> {
    let sql = if active_only {
        "SELECT id, name, slug, title, is_active FROM doctors WHERE is_active = 1 ORDER BY name"
    } else {
        "SELECT id, name, slug, title, is_active FROM doctors ORDER BY name"
    };
    sqlx::query_as(sql).fetch_all(pool).await
}

pub async fn appointment(pool: &MySqlPool, id: i64) -> sqlx::Result<Option<Appointment>> {
    sqlx::query_as(&format!("{APPT_SELECT} WHERE a.id = ?")).bind(id).fetch_optional(pool).await
}

pub struct NewAppointment {
    pub doctor_id: i64,
    pub centre_id: i64,
    pub date: NaiveDate,
    pub time: NaiveTime,
    pub name: String,
    pub mobile: String,
    pub email: Option<String>,
    pub dob: Option<NaiveDate>,
    pub gender: String,
    pub status: &'static str,
    pub source: &'static str,
    pub notes: Option<String>,
    pub client_ip: Option<String>,
}

pub enum InsertError {
    SlotTaken,
    Db(sqlx::Error),
}

impl From<sqlx::Error> for InsertError {
    fn from(e: sqlx::Error) -> Self {
        InsertError::Db(e)
    }
}

/// Inserts an appointment; the `uq_slot` index guarantees one booking per doctor per slot.
pub async fn insert_appointment(pool: &MySqlPool, a: &NewAppointment) -> Result<(i64, String), InsertError> {
    for _ in 0..5 {
        let code = ref_code();
        let res = sqlx::query(
            "INSERT INTO appointments (ref_code, doctor_id, centre_id, appointment_date, appointment_time, \
             patient_name, mobile, email, dob, gender, status, source, notes, client_ip) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(&code)
        .bind(a.doctor_id)
        .bind(a.centre_id)
        .bind(a.date)
        .bind(a.time)
        .bind(&a.name)
        .bind(&a.mobile)
        .bind(&a.email)
        .bind(a.dob)
        .bind(&a.gender)
        .bind(a.status)
        .bind(a.source)
        .bind(&a.notes)
        .bind(&a.client_ip)
        .execute(pool)
        .await;
        match res {
            Ok(r) => return Ok((r.last_insert_id() as i64, code)),
            Err(e) if is_duplicate(&e, "uq_slot") => return Err(InsertError::SlotTaken),
            Err(e) if is_duplicate(&e, "uq_ref") => continue,
            Err(e) => return Err(e.into()),
        }
    }
    Err(InsertError::Db(sqlx::Error::Protocol("could not generate a unique reference".into())))
}

pub async fn audit(
    pool: &MySqlPool,
    user_id: Option<i64>,
    ip: &str,
    action: &str,
    entity: &str,
    entity_id: Option<i64>,
    details: &str,
) {
    let res = sqlx::query("INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(user_id)
        .bind(action)
        .bind(entity)
        .bind(entity_id)
        .bind(details)
        .bind(ip)
        .execute(pool)
        .await;
    if let Err(e) = res {
        tracing::error!("audit log write failed: {e}");
    }
}
