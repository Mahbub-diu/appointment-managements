//! "New website booking" notifications: bell count, live polling JSON, and a paginated page.

use axum::extract::{Form, Query, State};
use axum::response::{Html, Redirect};
use axum::Json;
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::{MySql, QueryBuilder};

use super::scope;
use crate::auth::{CsrfForm, CurrentUser, FlashQuery};
use crate::error::{render, AppResult};
use crate::models::{status_label, Appointment, APPT_SELECT};
use crate::util::{fmt_time, fmt_utc};
use crate::views::{initials, opts, per_page, NoteRow, NotificationsPage, Pager, PER_PAGE_CHOICES};
use crate::AppState;

fn note(a: &Appointment, seen_at: chrono::NaiveDateTime) -> NoteRow {
    NoteRow {
        id: a.id,
        initials: initials(&a.patient_name),
        name: a.patient_name.clone(),
        mobile: a.mobile.clone(),
        when: format!("{} · {}", a.appointment_date.format("%a, %d %b"), fmt_time(a.appointment_time)),
        centre: a.centre_name.clone(),
        created: fmt_utc(a.created_at),
        unread: a.created_at > seen_at,
        status: a.status.clone(),
        status_label: status_label(&a.status),
    }
}

fn note_json(n: &NoteRow) -> Value {
    json!({
        "id": n.id,
        "initials": n.initials,
        "name": n.name,
        "when": n.when,
        "centre": n.centre,
        "created": n.created,
        "unread": n.unread,
        "url": format!("/admin/appointments/{}", n.id),
    })
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct PollQuery {
    /// Highest booking id the page already knows; newer ones come back in `new`.
    after: Option<i64>,
}

/// Polled by every admin page every ~20 seconds.
pub async fn poll(State(st): State<AppState>, user: CurrentUser, Query(q): Query<PollQuery>) -> AppResult<Json<Value>> {
    let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
    qb.push(" WHERE a.source = 'web'");
    scope(&mut qb, &user);
    qb.push(" ORDER BY a.id DESC LIMIT 8");
    let latest: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;

    let mut qb = QueryBuilder::<MySql>::new("SELECT COALESCE(MAX(a.id), 0) FROM appointments a WHERE a.source = 'web'");
    scope(&mut qb, &user);
    let latest_id: i64 = qb.build_query_scalar().fetch_one(&st.pool).await?;

    let new: Vec<Value> = match q.after {
        Some(after) if after < latest_id => {
            let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
            qb.push(" WHERE a.source = 'web' AND a.id > ").push_bind(after);
            scope(&mut qb, &user);
            qb.push(" ORDER BY a.id LIMIT 5");
            let rows: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;
            rows.iter().map(|a| note_json(&note(a, user.seen_at))).collect()
        }
        _ => Vec::new(),
    };

    Ok(Json(json!({
        "unread": user.unread,
        "latest_id": latest_id,
        "items": latest.iter().map(|a| note_json(&note(a, user.seen_at))).collect::<Vec<_>>(),
        "new": new,
    })))
}

pub async fn mark_read(State(st): State<AppState>, user: CurrentUser, Form(f): Form<CsrfForm>) -> AppResult<Redirect> {
    user.check_csrf(&f.csrf)?;
    sqlx::query("UPDATE users SET notifications_seen_at = UTC_TIMESTAMP() WHERE id = ?").bind(user.id).execute(&st.pool).await?;
    Ok(Redirect::to("/admin/notifications?msg=read"))
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct PageQuery {
    page: String,
    per: String,
    msg: String,
}

pub async fn page(State(st): State<AppState>, user: CurrentUser, Query(q): Query<PageQuery>) -> AppResult<Html<String>> {
    let per = per_page(&q.per);
    let mut qb = QueryBuilder::<MySql>::new("SELECT COUNT(*) FROM appointments a WHERE a.source = 'web'");
    scope(&mut qb, &user);
    let total: i64 = qb.build_query_scalar().fetch_one(&st.pool).await?;
    let page = Pager::clamp_page(total, q.page.parse().unwrap_or(1), per);

    let mut qb = QueryBuilder::<MySql>::new(APPT_SELECT);
    qb.push(" WHERE a.source = 'web'");
    scope(&mut qb, &user);
    qb.push(" ORDER BY a.id DESC LIMIT ").push_bind(per).push(" OFFSET ").push_bind((page - 1) * per);
    let rows: Vec<Appointment> = qb.build_query_as().fetch_all(&st.pool).await?;

    let flash = FlashQuery { msg: q.msg.clone(), err: String::new() };
    render(&NotificationsPage {
        nav: user.nav("notifications", &flash),
        rows: rows.iter().map(|a| note(a, user.seen_at)).collect(),
        pager: Pager::new(total, page, per, rows.len(), |p| format!("/admin/notifications?per={per}&page={p}")),
        per_opts: opts(
            PER_PAGE_CHOICES.iter().map(|n| (format!("/admin/notifications?per={n}"), format!("{n} per page"))),
            &format!("/admin/notifications?per={per}"),
        ),
    })
}
