//! Logged-in admin panel.

mod appointments;
mod settings;
mod users;

pub(crate) use users::insert_api_key;

use axum::extract::State;
use axum::response::Html;
use axum::routing::{get, post};
use axum::Router;
use chrono::Duration;
use sqlx::{MySql, QueryBuilder};

use crate::auth::{CurrentUser, Flash};
use crate::error::{render, AppResult};
use crate::models::{Appointment, APPT_SELECT};
use crate::util::{fmt_date, today};
use crate::views::{ApptRow, DashboardPage};
use crate::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(dashboard))
        .route("/appointments", get(appointments::list))
        .route("/appointments/export.csv", get(appointments::export))
        .route("/appointments/new", get(appointments::new_form).post(appointments::create))
        .route("/appointments/{id}", get(appointments::show))
        .route("/appointments/{id}/status", post(appointments::set_status))
        .route("/appointments/{id}/edit", post(appointments::update))
        .route("/settings", get(settings::page))
        .route("/settings/centres", post(settings::save_centre))
        .route("/settings/doctors", post(settings::save_doctor))
        .route("/settings/schedules", post(settings::save_schedule))
        .route("/settings/schedules/{id}/delete", post(settings::delete_schedule))
        .route("/settings/closed", post(settings::add_closed))
        .route("/settings/closed/{id}/delete", post(settings::delete_closed))
        .route("/users", get(users::page).post(users::create))
        .route("/users/{id}/toggle", post(users::toggle))
        .route("/users/{id}/password", post(users::reset_password))
        .route("/api-keys", get(users::api_keys).post(users::create_api_key))
        .route("/api-keys/{id}/revoke", post(users::revoke_api_key))
        .route("/account", get(users::account).post(users::change_password))
}

/// Restricts a query on `appointments a` to the doctor's own rows when the user is a doctor.
pub(crate) fn scope(qb: &mut QueryBuilder<'_, MySql>, user: &CurrentUser) {
    if let Some(doctor_id) = user.doctor_scope() {
        qb.push(" AND a.doctor_id = ").push_bind(doctor_id);
    }
}

async fn dashboard(State(st): State<AppState>, user: CurrentUser, flash: Flash) -> AppResult<Html<String>> {
    let today = today();

    let mut qb = QueryBuilder::<MySql>::new("SELECT a.status, COUNT(*) FROM appointments a WHERE a.appointment_date = ");
    qb.push_bind(today);
    scope(&mut qb, &user);
    qb.push(" GROUP BY a.status");
    let counts: Vec<(String, i64)> = qb.build_query_as().fetch_all(&st.pool).await?;
    let count = |s: &str| counts.iter().filter(|(k, _)| k == s).map(|(_, n)| *n).sum::<i64>();

    let mut qb = QueryBuilder::<MySql>::new("SELECT COUNT(*) FROM appointments a WHERE a.status = 'pending' AND a.appointment_date >= ");
    qb.push_bind(today);
    scope(&mut qb, &user);
    let pending_upcoming: i64 = qb.build_query_scalar().fetch_one(&st.pool).await?;

    let mut qb = QueryBuilder::<MySql>::new("SELECT COUNT(*) FROM appointments a WHERE a.status <> 'cancelled' AND a.appointment_date BETWEEN ");
    qb.push_bind(today).push(" AND ").push_bind(today + Duration::days(6));
    scope(&mut qb, &user);
    let week_total: i64 = qb.build_query_scalar().fetch_one(&st.pool).await?;

    let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
    qb.push(" WHERE a.status <> 'cancelled' AND a.appointment_date = ").push_bind(today);
    scope(&mut qb, &user);
    qb.push(" ORDER BY a.appointment_time");
    let today_rows: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;

    let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
    qb.push(" WHERE a.status = 'pending' AND a.appointment_date >= ").push_bind(today);
    scope(&mut qb, &user);
    qb.push(" ORDER BY a.appointment_date, a.appointment_time LIMIT 15");
    let pending_rows: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;

    render(&DashboardPage {
        nav: user.nav("dashboard", &flash),
        today_label: fmt_date(today),
        today_total: counts.iter().filter(|(k, _)| k != "cancelled").map(|(_, n)| *n).sum(),
        today_pending: count("pending"),
        today_confirmed: count("confirmed"),
        today_done: count("completed"),
        pending_upcoming,
        week_total,
        today_rows: today_rows.iter().map(ApptRow::from).collect(),
        pending_rows: pending_rows.iter().map(ApptRow::from).collect(),
    })
}
