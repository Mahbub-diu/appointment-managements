//! Centres, doctors, weekly schedules and closed dates (admin only).

use axum::extract::{Form, Path, State};
use axum::response::{Html, Redirect};
use chrono::{Duration, NaiveDate};
use serde::Deserialize;

use crate::auth::{CsrfForm, CurrentUser, Flash};
use crate::error::{render, AppResult};
use crate::models::{self, audit};
use crate::slots::{parse_numbers, parse_times, weekdays_label};
use crate::util::{clean_text, hhmm, is_duplicate, parse_date, today};
use crate::views::{centre_opts, doctor_opts, opts_with_blank, ClosedRow, ScheduleRow, SettingsPage};
use crate::AppState;

const BACK: &str = "/admin/settings";

fn back(key: &str, ok: bool) -> Redirect {
    Redirect::to(&format!("{BACK}?{}={key}", if ok { "msg" } else { "err" }))
}

pub async fn page(State(st): State<AppState>, user: CurrentUser, flash: Flash) -> AppResult<Html<String>> {
    user.require_admin()?;
    let centres = models::centres(&st.pool, false).await?;
    let doctors = models::doctors(&st.pool, false).await?;

    let schedules: Vec<(i64, String, String, String, String, String, bool)> = sqlx::query_as(
        "SELECT s.id, d.name, c.name, s.weekdays, s.month_weeks, s.slot_times, s.is_active \
         FROM schedules s JOIN doctors d ON d.id = s.doctor_id JOIN centres c ON c.id = s.centre_id \
         ORDER BY d.name, c.sort_order, s.id",
    )
    .fetch_all(&st.pool)
    .await?;

    let closed: Vec<(i64, NaiveDate, Option<String>, Option<String>, String)> = sqlx::query_as(
        "SELECT x.id, x.closed_on, c.name, d.name, x.reason FROM closed_dates x \
         LEFT JOIN centres c ON c.id = x.centre_id LEFT JOIN doctors d ON d.id = x.doctor_id \
         WHERE x.closed_on >= ? ORDER BY x.closed_on",
    )
    .bind(today() - Duration::days(7))
    .fetch_all(&st.pool)
    .await?;

    render(&SettingsPage {
        nav: user.nav("settings", &flash),
        centre_opts: centre_opts(&centres, ""),
        doctor_opts: doctor_opts(&doctors, ""),
        closed_centre_opts: opts_with_blank("All centres", centres.iter().map(|c| (c.id, c.name.clone())), ""),
        schedules: schedules
            .into_iter()
            .map(|(id, doctor, centre, weekdays, month_weeks, slot_times, is_active)| {
                let times = parse_times(&slot_times).unwrap_or_default();
                ScheduleRow {
                    id,
                    doctor,
                    centre,
                    weekdays_label: weekdays_label(&weekdays),
                    weekdays,
                    month_weeks,
                    slot_count: times.len(),
                    slot_times: times.iter().map(|t| hhmm(*t)).collect::<Vec<_>>().join(", "),
                    is_active,
                }
            })
            .collect(),
        closed: closed
            .into_iter()
            .map(|(id, date, centre, doctor, reason)| ClosedRow {
                id,
                date: date.format("%a, %d %b %Y").to_string(),
                centre: match (centre, doctor) {
                    (Some(c), Some(d)) => format!("{c} · {d}"),
                    (Some(c), None) => c,
                    (None, Some(d)) => format!("All centres · {d}"),
                    (None, None) => "All centres".into(),
                },
                reason,
            })
            .collect(),
        centres,
        doctors,
    })
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct CentreForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    id: String,
    code: String,
    name: String,
    address: String,
    phone: String,
    sort_order: String,
    is_active: Option<String>,
}

pub async fn save_centre(State(st): State<AppState>, user: CurrentUser, Form(f): Form<CentreForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let code = clean_text(&f.code, 40).to_lowercase();
    let name = clean_text(&f.name, 150);
    if name.is_empty() || code.is_empty() || !code.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        return Ok(back("invalid", false));
    }
    let address = clean_text(&f.address, 255);
    let phone = clean_text(&f.phone, 40);
    let sort: i32 = f.sort_order.trim().parse().unwrap_or(0);
    let active = f.is_active.is_some();
    let res = match f.id.parse::<i64>() {
        Ok(id) => {
            sqlx::query("UPDATE centres SET code = ?, name = ?, address = ?, phone = ?, sort_order = ?, is_active = ? WHERE id = ?")
                .bind(&code)
                .bind(&name)
                .bind(&address)
                .bind(&phone)
                .bind(sort)
                .bind(active)
                .bind(id)
                .execute(&st.pool)
                .await
        }
        Err(_) => {
            sqlx::query("INSERT INTO centres (code, name, address, phone, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)")
                .bind(&code)
                .bind(&name)
                .bind(&address)
                .bind(&phone)
                .bind(sort)
                .bind(active)
                .execute(&st.pool)
                .await
        }
    };
    match res {
        Ok(_) => {}
        Err(e) if is_duplicate(&e, "uq_centre_code") => return Ok(back("code_taken", false)),
        Err(e) => return Err(e.into()),
    }
    audit(&st.pool, Some(user.id), &user.ip, "centre_saved", "centre", f.id.parse().ok(), &name).await;
    Ok(back("saved", true))
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct DoctorForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    id: String,
    name: String,
    slug: String,
    title: String,
    is_active: Option<String>,
}

pub async fn save_doctor(State(st): State<AppState>, user: CurrentUser, Form(f): Form<DoctorForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let name = clean_text(&f.name, 120);
    let slug = clean_text(&f.slug, 80).to_lowercase();
    if name.is_empty() || slug.is_empty() || !slug.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') {
        return Ok(back("invalid", false));
    }
    let title = clean_text(&f.title, 200);
    let active = f.is_active.is_some();
    let res = match f.id.parse::<i64>() {
        Ok(id) => {
            sqlx::query("UPDATE doctors SET name = ?, slug = ?, title = ?, is_active = ? WHERE id = ?")
                .bind(&name)
                .bind(&slug)
                .bind(&title)
                .bind(active)
                .bind(id)
                .execute(&st.pool)
                .await
        }
        Err(_) => {
            sqlx::query("INSERT INTO doctors (name, slug, title, is_active) VALUES (?, ?, ?, ?)")
                .bind(&name)
                .bind(&slug)
                .bind(&title)
                .bind(active)
                .execute(&st.pool)
                .await
        }
    };
    match res {
        Ok(_) => {}
        Err(e) if is_duplicate(&e, "uq_doctor_slug") => return Ok(back("code_taken", false)),
        Err(e) => return Err(e.into()),
    }
    audit(&st.pool, Some(user.id), &user.ip, "doctor_saved", "doctor", f.id.parse().ok(), &name).await;
    Ok(back("saved", true))
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct ScheduleForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    id: String,
    doctor_id: String,
    centre_id: String,
    weekdays: String,
    month_weeks: String,
    slot_times: String,
    is_active: Option<String>,
}

pub async fn save_schedule(State(st): State<AppState>, user: CurrentUser, Form(f): Form<ScheduleForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let days = parse_numbers(&f.weekdays, 0, 6);
    let weeks = parse_numbers(&f.month_weeks, 1, 5);
    let times = parse_times(&f.slot_times);
    let (Ok(days), Ok(weeks), Ok(times)) = (days, weeks, times) else {
        return Ok(back("invalid", false));
    };
    if days.is_empty() || times.is_empty() {
        return Ok(back("invalid", false));
    }
    let join = |v: &[u32]| v.iter().map(u32::to_string).collect::<Vec<_>>().join(",");
    let days = join(&days);
    let weeks = join(&weeks);
    let times = times.iter().map(|t| hhmm(*t)).collect::<Vec<_>>().join(",");
    let active = f.is_active.is_some();

    let res = match f.id.parse::<i64>() {
        Ok(id) => {
            sqlx::query("UPDATE schedules SET weekdays = ?, month_weeks = ?, slot_times = ?, is_active = ? WHERE id = ?")
                .bind(&days)
                .bind(&weeks)
                .bind(&times)
                .bind(active)
                .bind(id)
                .execute(&st.pool)
                .await
        }
        Err(_) => {
            let (Ok(doctor_id), Ok(centre_id)) = (f.doctor_id.parse::<i64>(), f.centre_id.parse::<i64>()) else {
                return Ok(back("invalid", false));
            };
            sqlx::query("INSERT INTO schedules (doctor_id, centre_id, weekdays, month_weeks, slot_times, is_active) VALUES (?, ?, ?, ?, ?, ?)")
                .bind(doctor_id)
                .bind(centre_id)
                .bind(&days)
                .bind(&weeks)
                .bind(&times)
                .bind(active)
                .execute(&st.pool)
                .await
        }
    };
    match res {
        Ok(_) => {}
        Err(e) if e.as_database_error().is_some_and(|d| d.message().contains("foreign key")) => return Ok(back("invalid", false)),
        Err(e) => return Err(e.into()),
    }
    audit(&st.pool, Some(user.id), &user.ip, "schedule_saved", "schedule", f.id.parse().ok(), &format!("days {days}; weeks {weeks}; {times}")).await;
    Ok(back("saved", true))
}

pub async fn delete_schedule(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<CsrfForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    sqlx::query("DELETE FROM schedules WHERE id = ?").bind(id).execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &user.ip, "schedule_deleted", "schedule", Some(id), "").await;
    Ok(back("deleted", true))
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct ClosedForm {
    #[serde(rename = "_csrf")]
    csrf: String,
    closed_on: String,
    centre_id: String,
    reason: String,
}

pub async fn add_closed(State(st): State<AppState>, user: CurrentUser, Form(f): Form<ClosedForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    let Some(date) = parse_date(&f.closed_on) else {
        return Ok(back("invalid", false));
    };
    let centre: Option<i64> = f.centre_id.parse().ok();
    let reason = clean_text(&f.reason, 200);
    let res = sqlx::query("INSERT INTO closed_dates (closed_on, centre_id, reason) VALUES (?, ?, ?)")
        .bind(date)
        .bind(centre)
        .bind(&reason)
        .execute(&st.pool)
        .await;
    match res {
        Ok(_) => {}
        Err(e) if e.as_database_error().is_some_and(|d| d.message().contains("foreign key")) => return Ok(back("invalid", false)),
        Err(e) => return Err(e.into()),
    }
    audit(&st.pool, Some(user.id), &user.ip, "closed_date_added", "closed_date", None, &format!("{date} {reason}")).await;
    Ok(back("saved", true))
}

pub async fn delete_closed(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<CsrfForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_admin()?;
    sqlx::query("DELETE FROM closed_dates WHERE id = ?").bind(id).execute(&st.pool).await?;
    audit(&st.pool, Some(user.id), &user.ip, "closed_date_deleted", "closed_date", Some(id), "").await;
    Ok(back("deleted", true))
}
