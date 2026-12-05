use axum::extract::{Form, Path, Query, State};
use axum::http::header;
use axum::response::{Html, IntoResponse, Redirect, Response};
use chrono::NaiveDate;
use serde::Deserialize;
use sqlx::{MySql, QueryBuilder};

use super::scope;
use crate::auth::{CurrentUser, Flash, FlashQuery};
use crate::error::{render, AppError, AppResult};
use crate::models::{
    self, audit, insert_appointment, is_status, status_label, Appointment, InsertError, NewAppointment, APPT_SELECT, GENDERS,
    STATUSES,
};
use crate::util::{clean_text, csv_cell, fmt_date, fmt_time, fmt_utc, is_duplicate, parse_date, parse_time, query_string, today, url_encode, validate_patient};
use crate::views::{
    centre_opts, doctor_opts, opts, opts_with_blank, per_page, ApptForm, ApptRow, HistoryRow, ListPage, NewPage, Pager, ShowPage, Tab,
    PER_PAGE_CHOICES,
};
use crate::AppState;

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct ListQuery {
    from: Option<String>,
    to: String,
    status: String,
    centre: String,
    q: String,
    page: String,
    per: String,
}

struct Filters {
    from: Option<NaiveDate>,
    to: Option<NaiveDate>,
    status: Option<String>,
    centre_id: Option<i64>,
    q: Option<String>,
}

impl ListQuery {
    /// With no `from` in the URL at all, show upcoming appointments; an empty `from` means "any date".
    fn from_str(&self) -> String {
        match &self.from {
            None => today().format("%Y-%m-%d").to_string(),
            Some(s) => s.trim().to_string(),
        }
    }

    fn filters(&self) -> Filters {
        let q = self.q.trim();
        Filters {
            from: parse_date(&self.from_str()),
            to: parse_date(&self.to),
            status: is_status(&self.status).then(|| self.status.clone()),
            centre_id: self.centre.trim().parse().ok(),
            q: (!q.is_empty()).then(|| q.chars().take(60).collect()),
        }
    }
}

fn push_filters(qb: &mut QueryBuilder<'_, MySql>, f: &Filters, user: &CurrentUser) {
    qb.push(" WHERE 1 = 1");
    if let Some(d) = f.from {
        qb.push(" AND a.appointment_date >= ").push_bind(d);
    }
    if let Some(d) = f.to {
        qb.push(" AND a.appointment_date <= ").push_bind(d);
    }
    if let Some(s) = &f.status {
        qb.push(" AND a.status = ").push_bind(s.clone());
    }
    if let Some(c) = f.centre_id {
        qb.push(" AND a.centre_id = ").push_bind(c);
    }
    if let Some(q) = &f.q {
        let like = format!("%{}%", q.replace('\\', "\\\\").replace('%', "\\%").replace('_', "\\_"));
        qb.push(" AND (a.patient_name LIKE ")
            .push_bind(like.clone())
            .push(" OR a.mobile LIKE ")
            .push_bind(like.clone())
            .push(" OR a.ref_code LIKE ")
            .push_bind(like)
            .push(")");
    }
    scope(qb, user);
}

pub async fn list(State(st): State<AppState>, user: CurrentUser, Query(lq): Query<ListQuery>) -> AppResult<Html<String>> {
    let f = lq.filters();
    let per = per_page(&lq.per);

    let mut qb = QueryBuilder::<MySql>::new("SELECT COUNT(*) FROM appointments a");
    push_filters(&mut qb, &f, &user);
    let total: i64 = qb.build_query_scalar().fetch_one(&st.pool).await?;
    let page = Pager::clamp_page(total, lq.page.parse().unwrap_or(1), per);

    let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
    push_filters(&mut qb, &f, &user);
    qb.push(" ORDER BY a.appointment_date, a.appointment_time LIMIT ")
        .push_bind(per)
        .push(" OFFSET ")
        .push_bind((page - 1) * per);
    let rows: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;

    // Count per status with every filter except status, for the tabs.
    let no_status = Filters { status: None, ..lq.filters() };
    let mut qb = QueryBuilder::<MySql>::new("SELECT a.status, COUNT(*) FROM appointments a");
    push_filters(&mut qb, &no_status, &user);
    qb.push(" GROUP BY a.status");
    let by_status: Vec<(String, i64)> = qb.build_query_as().fetch_all(&st.pool).await?;

    let from = lq.from_str();
    let rest = [("to", lq.to.as_str()), ("status", lq.status.as_str()), ("centre", lq.centre.as_str()), ("q", lq.q.as_str())];
    // `from` is always present (even empty) so "any date" survives paging and export.
    let base = format!("from={}&{}", url_encode(&from), query_string(&rest));
    let with_page = |p: i64| format!("/admin/appointments?{base}&per={per}&page={p}");
    let with_status = |s: &str| {
        let rest = [("to", lq.to.as_str()), ("status", s), ("centre", lq.centre.as_str()), ("q", lq.q.as_str())];
        format!("/admin/appointments?from={}&{}", url_encode(&from), query_string(&rest))
    };
    let mut tabs = vec![Tab {
        label: "All",
        url: with_status(""),
        count: by_status.iter().map(|(_, n)| *n).sum(),
        active: !is_status(&lq.status),
    }];
    tabs.extend(STATUSES.iter().map(|(k, label)| Tab {
        label,
        url: with_status(k),
        count: by_status.iter().filter(|(s, _)| s == k).map(|(_, n)| *n).sum(),
        active: lq.status == *k,
    }));

    let today_s = today().format("%Y-%m-%d").to_string();
    let keep = [("status", lq.status.as_str()), ("centre", lq.centre.as_str()), ("q", lq.q.as_str())];
    let keep_qs = query_string(&keep);
    let range = if from.is_empty() && lq.to.is_empty() {
        "all"
    } else if from == today_s && lq.to == today_s {
        "today"
    } else if from == today_s && lq.to.is_empty() {
        "upcoming"
    } else {
        "custom"
    };
    let centres = models::centres(&st.pool, false).await?;

    render(&ListPage {
        nav: user.nav("appointments", &FlashQuery::default()),
        rows: rows.iter().map(ApptRow::from).collect(),
        tabs,
        status: lq.status.clone(),
        from: from.clone(),
        to: lq.to.clone(),
        q: lq.q.clone(),
        centres: opts_with_blank("All centres", centres.iter().map(|c| (c.id, c.name.clone())), &lq.centre),
        pager: Pager::new(total, page, per, rows.len(), with_page),
        per_opts: opts(
            PER_PAGE_CHOICES.iter().map(|n| (format!("/admin/appointments?{base}&per={n}"), format!("{n} per page"))),
            &format!("/admin/appointments?{base}&per={per}"),
        ),
        upcoming_url: format!("/admin/appointments?from={today_s}&{keep_qs}"),
        today_url: format!("/admin/appointments?from={today_s}&to={today_s}&{keep_qs}"),
        all_url: format!("/admin/appointments?from=&{keep_qs}"),
        range,
        export_url: format!("/admin/appointments/export.csv?{base}"),
    })
}

pub async fn export(State(st): State<AppState>, user: CurrentUser, Query(lq): Query<ListQuery>) -> AppResult<Response> {
    let f = lq.filters();
    let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
    push_filters(&mut qb, &f, &user);
    qb.push(" ORDER BY a.appointment_date, a.appointment_time LIMIT 20000");
    let rows: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;

    // BOM so Excel opens Bangla names correctly.
    let mut out = String::from("\u{feff}Reference,Date,Time,Patient,Mobile,Email,Date of birth,Gender,Centre,Doctor,Status,Source,Notes,Booked at\r\n");
    for a in &rows {
        let cells = [
            a.ref_code.clone(),
            a.appointment_date.format("%Y-%m-%d").to_string(),
            fmt_time(a.appointment_time),
            a.patient_name.clone(),
            a.mobile.clone(),
            a.email.clone().unwrap_or_default(),
            a.dob.map(|d| d.format("%Y-%m-%d").to_string()).unwrap_or_default(),
            a.gender.clone(),
            a.centre_name.clone(),
            a.doctor_name.clone(),
            status_label(&a.status).to_string(),
            a.source.clone(),
            a.notes.clone().unwrap_or_default(),
            fmt_utc(a.created_at),
        ];
        out.push_str(&cells.iter().map(|c| csv_cell(c)).collect::<Vec<_>>().join(","));
        out.push_str("\r\n");
    }
    audit(&st.pool, Some(user.id), &user.ip, "export_csv", "appointment", None, &format!("{} rows", rows.len())).await;
    let filename = format!("attachment; filename=\"appointments-{}.csv\"", today().format("%Y%m%d"));
    Ok(([(header::CONTENT_TYPE, "text/csv; charset=utf-8".to_string()), (header::CONTENT_DISPOSITION, filename)], out).into_response())
}

/// Loads an appointment the user may see (doctors only see their own).
async fn load(st: &AppState, user: &CurrentUser, id: i64) -> AppResult<Appointment> {
    let a = models::appointment(&st.pool, id).await?.ok_or(AppError::NotFound)?;
    match user.doctor_scope() {
        Some(d) if d != a.doctor_id => Err(AppError::NotFound),
        _ => Ok(a),
    }
}

pub async fn show(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, flash: Flash) -> AppResult<Html<String>> {
    let a = load(&st, &user, id).await?;
    let history: Vec<(chrono::NaiveDateTime, Option<String>, String, String)> = sqlx::query_as(
        "SELECT l.created_at, u.name, l.action, l.details FROM audit_logs l LEFT JOIN users u ON u.id = l.user_id \
         WHERE l.entity = 'appointment' AND l.entity_id = ? ORDER BY l.id DESC LIMIT 50",
    )
    .bind(id)
    .fetch_all(&st.pool)
    .await?;
    let centres = models::centres(&st.pool, false).await?;
    let form = ApptForm::from_appt(&a);
    render(&ShowPage {
        nav: user.nav("appointments", &flash),
        status_actions: opts(STATUSES.iter().filter(|(k, _)| *k != a.status).copied(), ""),
        can_edit: user.can_manage(),
        centres: centre_opts(&centres, &form.centre_id),
        genders: opts(GENDERS, &form.gender),
        form,
        history: history
            .into_iter()
            .map(|(when, who, action, details)| HistoryRow {
                when: fmt_utc(when),
                who: who.unwrap_or_else(|| "Website".into()),
                action: action.replace('_', " "),
                details,
            })
            .collect(),
        a: ApptRow::from(&a),
    })
}

#[derive(Deserialize)]
pub struct StatusForm {
    #[serde(rename = "_csrf", default)]
    csrf: String,
    #[serde(default)]
    status: String,
}

pub async fn set_status(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<StatusForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    let a = load(&st, &user, id).await?;
    if !is_status(&f.status) {
        return Err(AppError::BadRequest("Unknown status.".into()));
    }
    let back = format!("/admin/appointments/{id}");
    match sqlx::query("UPDATE appointments SET status = ? WHERE id = ?").bind(&f.status).bind(id).execute(&st.pool).await {
        Ok(_) => {}
        Err(e) if is_duplicate(&e, "uq_slot") => return Ok(Redirect::to(&format!("{back}?err=slot_taken"))),
        Err(e) => return Err(e.into()),
    }
    let details = format!("{} → {}", status_label(&a.status), status_label(&f.status));
    audit(&st.pool, Some(user.id), &user.ip, "status_changed", "appointment", Some(id), &details).await;
    Ok(Redirect::to(&format!("{back}?msg=status")))
}

struct Checked {
    centre_id: i64,
    date: NaiveDate,
    time: chrono::NaiveTime,
    p: crate::util::PatientInput,
    notes: Option<String>,
}

fn check_form(f: &ApptForm) -> Result<Checked, &'static str> {
    let centre_id = f.centre_id.parse().map_err(|_| "Select a centre.")?;
    let date = parse_date(&f.date).ok_or("Enter a valid date.")?;
    let time = parse_time(&f.time).ok_or("Enter a valid time.")?;
    let p = validate_patient(&f.name, &f.mobile, &f.email, &f.dob, &f.gender).map_err(|e| e.en)?;
    let notes = clean_text(&f.notes, 2000);
    Ok(Checked { centre_id, date, time, p, notes: (!notes.is_empty()).then_some(notes) })
}

pub async fn update(State(st): State<AppState>, user: CurrentUser, Path(id): Path<i64>, Form(f): Form<ApptForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    user.require_manage()?;
    let a = load(&st, &user, id).await?;
    let back = format!("/admin/appointments/{id}");
    let Ok(c) = check_form(&f) else {
        return Ok(Redirect::to(&format!("{back}?err=invalid")));
    };
    let res = sqlx::query(
        // slot_seq first: MySQL applies SET assignments left to right. A moved booking always takes the
        // slot's single regular place (an imported double booking keeps its extra place only if it stays put).
        "UPDATE appointments SET slot_seq = IF(appointment_date = ? AND appointment_time = ?, slot_seq, 1), \
         centre_id = ?, appointment_date = ?, appointment_time = ?, patient_name = ?, mobile = ?, \
         email = ?, dob = ?, gender = ?, notes = ? WHERE id = ?",
    )
    .bind(c.date)
    .bind(c.time)
    .bind(c.centre_id)
    .bind(c.date)
    .bind(c.time)
    .bind(&c.p.name)
    .bind(&c.p.mobile)
    .bind(&c.p.email)
    .bind(c.p.dob)
    .bind(&c.p.gender)
    .bind(&c.notes)
    .bind(id)
    .execute(&st.pool)
    .await;
    match res {
        Ok(_) => {}
        Err(e) if is_duplicate(&e, "uq_slot") => return Ok(Redirect::to(&format!("{back}?err=slot_taken"))),
        Err(e) if e.as_database_error().is_some_and(|d| d.message().contains("foreign key")) => {
            return Ok(Redirect::to(&format!("{back}?err=invalid")))
        }
        Err(e) => return Err(e.into()),
    }

    let mut changes = Vec::new();
    if a.appointment_date != c.date || a.appointment_time != c.time {
        changes.push(format!(
            "rescheduled {} {} → {} {}",
            fmt_date(a.appointment_date),
            fmt_time(a.appointment_time),
            fmt_date(c.date),
            fmt_time(c.time)
        ));
    }
    if a.centre_id != c.centre_id {
        changes.push("centre changed".into());
    }
    if a.patient_name != c.p.name || a.mobile != c.p.mobile || a.email != c.p.email || a.dob != c.p.dob || a.gender != c.p.gender {
        changes.push("patient details edited".into());
    }
    if a.notes != c.notes {
        changes.push("notes edited".into());
    }
    if !changes.is_empty() {
        audit(&st.pool, Some(user.id), &user.ip, "edited", "appointment", Some(id), &changes.join("; ")).await;
    }
    Ok(Redirect::to(&format!("{back}?msg=saved")))
}

async fn new_page(st: &AppState, user: &CurrentUser, form: ApptForm, error: &str) -> AppResult<Html<String>> {
    let doctors = models::doctors(&st.pool, true).await?;
    let centres = models::centres(&st.pool, true).await?;
    render(&NewPage {
        nav: user.nav("new", &FlashQuery::default()),
        error: error.to_string(),
        doctors: doctor_opts(&doctors, &form.doctor_id),
        centres: centre_opts(&centres, &form.centre_id),
        genders: opts_with_blank("Select…", GENDERS, &form.gender),
        statuses: opts([("confirmed", "Confirmed"), ("pending", "Pending")], &form.status),
        form,
    })
}

pub async fn new_form(State(st): State<AppState>, user: CurrentUser) -> AppResult<Html<String>> {
    user.require_manage()?;
    let form = ApptForm { date: today().format("%Y-%m-%d").to_string(), status: "confirmed".into(), ..Default::default() };
    new_page(&st, &user, form, "").await
}

pub async fn create(State(st): State<AppState>, user: CurrentUser, Form(f): Form<ApptForm>) -> AppResult<Response> {
    user.check_csrf(&f.csrf)?;
    user.require_manage()?;
    let c = match check_form(&f) {
        Ok(c) => c,
        Err(msg) => return Ok(new_page(&st, &user, f, msg).await?.into_response()),
    };
    let Ok(doctor_id) = f.doctor_id.parse::<i64>() else {
        return Ok(new_page(&st, &user, f, "Select a doctor.").await?.into_response());
    };
    let status = if f.status == "pending" { "pending" } else { "confirmed" };
    let new = NewAppointment {
        doctor_id,
        centre_id: c.centre_id,
        date: c.date,
        time: c.time,
        name: c.p.name,
        mobile: c.p.mobile,
        email: c.p.email,
        dob: c.p.dob,
        gender: c.p.gender,
        status,
        source: "admin",
        notes: c.notes,
        client_ip: None,
    };
    match insert_appointment(&st.pool, &new).await {
        Ok((id, reference)) => {
            audit(&st.pool, Some(user.id), &user.ip, "created", "appointment", Some(id), &reference).await;
            Ok(Redirect::to(&format!("/admin/appointments/{id}?msg=created")).into_response())
        }
        Err(InsertError::SlotTaken) => {
            Ok(new_page(&st, &user, f, "That time slot is already booked for this doctor. Pick another time.").await?.into_response())
        }
        Err(InsertError::Db(e)) if e.as_database_error().is_some_and(|d| d.message().contains("foreign key")) => {
            Ok(new_page(&st, &user, f, "Select a valid doctor and centre.").await?.into_response())
        }
        Err(InsertError::Db(e)) => Err(e.into()),
    }
}
