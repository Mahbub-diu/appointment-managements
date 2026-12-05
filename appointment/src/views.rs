//! Askama templates and the small view models they render.

use askama::Template;
use serde::Deserialize;

use crate::models::{status_label, Appointment, Centre, Doctor};
use crate::util::{fmt_date, fmt_time, fmt_utc, hhmm};

/// Up to two initials for an avatar ("Rahim Uddin" -> "RU").
pub fn initials(name: &str) -> String {
    let s: String = name.split_whitespace().take(2).filter_map(|w| w.chars().next()).collect();
    if s.is_empty() { "?".into() } else { s.to_uppercase() }
}

/// Sidebar data shared by every logged-in page.
pub struct Nav {
    pub name: String,
    pub initials: String,
    pub role: String,
    pub csrf: String,
    pub is_admin: bool,
    pub can_manage: bool,
    pub active: &'static str,
    pub flash: String,
    pub flash_err: bool,
    /// Unread website bookings for the bell ("" when none, "99+" when many).
    pub unread_badge: String,
}

/// One link of a numbered pager. `gap` renders "…" instead of a link.
pub struct PageLink {
    pub label: String,
    pub url: String,
    pub active: bool,
    pub gap: bool,
}

/// Numbered pager data shared by every paginated table.
pub struct Pager {
    pub total: i64,
    pub first: i64,
    pub last: i64,
    pub page: i64,
    pub pages: i64,
    pub per: i64,
    pub links: Vec<PageLink>,
    pub prev_url: String,
    pub next_url: String,
}

pub const PER_PAGE_CHOICES: [i64; 4] = [10, 25, 50, 100];

pub fn per_page(raw: &str) -> i64 {
    raw.parse().ok().filter(|n| PER_PAGE_CHOICES.contains(n)).unwrap_or(25)
}

impl Pager {
    /// `url(page)` builds the link for a page; `shown` is how many rows this page holds.
    pub fn new(total: i64, page: i64, per: i64, shown: usize, url: impl Fn(i64) -> String) -> Self {
        let pages = ((total + per - 1) / per).max(1);
        let page = page.clamp(1, pages);
        let mut links = Vec::new();
        let mut last_added = 0;
        for p in 1..=pages {
            let near = (p - page).abs() <= 1;
            if p == 1 || p == pages || near {
                if last_added != 0 && p - last_added > 1 {
                    links.push(PageLink { label: "…".into(), url: String::new(), active: false, gap: true });
                }
                links.push(PageLink { label: p.to_string(), url: url(p), active: p == page, gap: false });
                last_added = p;
            }
        }
        Self {
            total,
            first: if total == 0 { 0 } else { (page - 1) * per + 1 },
            last: (page - 1) * per + shown as i64,
            page,
            pages,
            per,
            prev_url: if page > 1 { url(page - 1) } else { String::new() },
            next_url: if page < pages { url(page + 1) } else { String::new() },
            links,
        }
    }

    /// Clamps a requested page number for the SQL OFFSET before rows are fetched.
    pub fn clamp_page(total: i64, page: i64, per: i64) -> i64 {
        page.clamp(1, ((total + per - 1) / per).max(1))
    }
}

pub struct NoteRow {
    pub id: i64,
    pub initials: String,
    pub name: String,
    pub mobile: String,
    pub when: String,
    pub centre: String,
    pub created: String,
    pub unread: bool,
    pub status: String,
    pub status_label: &'static str,
}

/// One `<option>` of a `<select>`.
pub struct Opt {
    pub value: String,
    pub label: String,
    pub selected: bool,
}

pub fn opts<I, V, L>(items: I, selected: &str) -> Vec<Opt>
where
    I: IntoIterator<Item = (V, L)>,
    V: ToString,
    L: ToString,
{
    items
        .into_iter()
        .map(|(v, l)| {
            let value = v.to_string();
            Opt { selected: value == selected, value, label: l.to_string() }
        })
        .collect()
}

/// `opts` with a leading "any"/"none" choice whose value is empty.
pub fn opts_with_blank<I, V, L>(blank: &str, items: I, selected: &str) -> Vec<Opt>
where
    I: IntoIterator<Item = (V, L)>,
    V: ToString,
    L: ToString,
{
    let mut v = vec![Opt { value: String::new(), label: blank.to_string(), selected: selected.is_empty() }];
    v.extend(opts(items, selected));
    v
}

pub fn centre_opts(centres: &[Centre], selected: &str) -> Vec<Opt> {
    opts(centres.iter().map(|c| (c.id, c.name.clone())), selected)
}

pub fn doctor_opts(doctors: &[Doctor], selected: &str) -> Vec<Opt> {
    opts(doctors.iter().map(|d| (d.id, d.name.clone())), selected)
}

pub struct ApptRow {
    pub id: i64,
    pub ref_code: String,
    pub initials: String,
    pub date_short: String,
    pub date: String,
    pub time: String,
    pub patient_name: String,
    pub mobile: String,
    pub email: String,
    pub dob: String,
    pub gender: String,
    pub centre: String,
    pub doctor: String,
    pub status: String,
    pub status_label: &'static str,
    pub source: String,
    pub notes: String,
    pub created: String,
}

impl ApptRow {
    pub fn from(a: &Appointment) -> Self {
        let mut gender = a.gender.clone();
        if let Some(first) = gender.get_mut(0..1) {
            first.make_ascii_uppercase();
        }
        Self {
            id: a.id,
            ref_code: a.ref_code.clone(),
            initials: initials(&a.patient_name),
            date_short: a.appointment_date.format("%a, %d %b").to_string(),
            date: fmt_date(a.appointment_date),
            time: fmt_time(a.appointment_time),
            patient_name: a.patient_name.clone(),
            mobile: a.mobile.clone(),
            email: a.email.clone().unwrap_or_default(),
            dob: a.dob.map(|d| d.format("%d %b %Y").to_string()).unwrap_or_default(),
            gender,
            centre: a.centre_name.clone(),
            doctor: a.doctor_name.clone(),
            status: a.status.clone(),
            status_label: status_label(&a.status),
            source: match a.source.as_str() {
                "web" => "Website".into(),
                "import" => "Old system".into(),
                _ => "Admin panel".into(),
            },
            notes: a.notes.clone().unwrap_or_default(),
            created: fmt_utc(a.created_at),
        }
    }
}

/// Appointment form fields, used both to read a POST and to refill the form.
#[derive(Deserialize, Default, Clone)]
#[serde(default)]
pub struct ApptForm {
    #[serde(rename = "_csrf")]
    pub csrf: String,
    pub doctor_id: String,
    pub centre_id: String,
    pub date: String,
    pub time: String,
    pub name: String,
    pub mobile: String,
    pub email: String,
    pub dob: String,
    pub gender: String,
    pub notes: String,
    pub status: String,
}

impl ApptForm {
    pub fn from_appt(a: &Appointment) -> Self {
        Self {
            csrf: String::new(),
            doctor_id: a.doctor_id.to_string(),
            centre_id: a.centre_id.to_string(),
            date: a.appointment_date.format("%Y-%m-%d").to_string(),
            time: hhmm(a.appointment_time),
            name: a.patient_name.clone(),
            mobile: a.mobile.clone(),
            email: a.email.clone().unwrap_or_default(),
            dob: a.dob.map(|d| d.format("%Y-%m-%d").to_string()).unwrap_or_default(),
            gender: a.gender.clone(),
            notes: a.notes.clone().unwrap_or_default(),
            status: a.status.clone(),
        }
    }
}

pub struct HistoryRow {
    pub when: String,
    pub who: String,
    pub action: String,
    pub details: String,
}

pub struct ScheduleRow {
    pub id: i64,
    pub doctor: String,
    pub centre: String,
    pub weekdays: String,
    pub weekdays_label: String,
    pub month_weeks: String,
    pub slot_times: String,
    pub slot_count: usize,
    pub is_active: bool,
}

pub struct ClosedRow {
    pub id: i64,
    pub date: String,
    pub centre: String,
    pub reason: String,
}

/// One column of the "next 7 days" chart.
pub struct DayBar {
    pub weekday: String,
    pub day: String,
    pub count: i64,
    /// Bar height in px on a 140px track (0 when empty), and its top y.
    pub bar: i64,
    pub bar_y: i64,
    pub is_today: bool,
    /// Only the busiest day and today carry a value label; the rest are in the tooltip and table.
    pub show_value: bool,
    pub tip: String,
    pub url: String,
}

/// A status filter tab on the appointment list.
pub struct Tab {
    pub label: &'static str,
    pub url: String,
    pub count: i64,
    pub active: bool,
}

pub struct UserRow {
    pub id: i64,
    pub initials: String,
    pub name: String,
    pub email: String,
    pub role: String,
    pub doctor: String,
    pub is_active: bool,
    pub last_login: String,
    pub is_self: bool,
}

pub struct KeyRow {
    pub id: i64,
    pub name: String,
    pub prefix: String,
    pub doctor: String,
    /// Websites allowed to book from the browser, ", " separated.
    pub origins: String,
    pub is_active: bool,
    pub last_used: String,
    pub created: String,
}

#[derive(Template)]
#[template(path = "login.html")]
pub struct LoginPage {
    pub csrf: String,
    pub error: String,
    pub email: String,
}

#[derive(Template)]
#[template(path = "error.html")]
pub struct ErrorPage {
    pub code: u16,
    pub message: String,
}

#[derive(Template)]
#[template(path = "dashboard.html")]
pub struct DashboardPage {
    pub nav: Nav,
    pub greeting: String,
    pub week: Vec<DayBar>,
    pub today_label: String,
    pub today_total: i64,
    pub today_pending: i64,
    pub today_confirmed: i64,
    pub today_done: i64,
    pub pending_upcoming: i64,
    pub week_total: i64,
    pub today_rows: Vec<ApptRow>,
    pub pending_rows: Vec<ApptRow>,
}

#[derive(Template)]
#[template(path = "appointments.html")]
pub struct ListPage {
    pub nav: Nav,
    pub rows: Vec<ApptRow>,
    pub tabs: Vec<Tab>,
    pub status: String,
    pub from: String,
    pub to: String,
    pub q: String,
    pub centres: Vec<Opt>,
    pub pager: Pager,
    pub per_opts: Vec<Opt>,
    pub upcoming_url: String,
    pub today_url: String,
    pub all_url: String,
    pub range: &'static str,
    pub export_url: String,
}

#[derive(Template)]
#[template(path = "notifications.html")]
pub struct NotificationsPage {
    pub nav: Nav,
    pub rows: Vec<NoteRow>,
    pub pager: Pager,
    pub per_opts: Vec<Opt>,
}

#[derive(Template)]
#[template(path = "appointment_show.html")]
pub struct ShowPage {
    pub nav: Nav,
    pub a: ApptRow,
    pub status_actions: Vec<Opt>,
    pub can_edit: bool,
    pub form: ApptForm,
    pub centres: Vec<Opt>,
    pub genders: Vec<Opt>,
    pub history: Vec<HistoryRow>,
}

#[derive(Template)]
#[template(path = "appointment_new.html")]
pub struct NewPage {
    pub nav: Nav,
    pub error: String,
    pub form: ApptForm,
    pub doctors: Vec<Opt>,
    pub centres: Vec<Opt>,
    pub genders: Vec<Opt>,
    pub statuses: Vec<Opt>,
}

#[derive(Template)]
#[template(path = "settings.html")]
pub struct SettingsPage {
    pub nav: Nav,
    pub centres: Vec<Centre>,
    pub doctors: Vec<Doctor>,
    pub schedules: Vec<ScheduleRow>,
    pub closed: Vec<ClosedRow>,
    pub centre_opts: Vec<Opt>,
    pub doctor_opts: Vec<Opt>,
    pub closed_centre_opts: Vec<Opt>,
}

#[derive(Template)]
#[template(path = "users.html")]
pub struct UsersPage {
    pub nav: Nav,
    pub users: Vec<UserRow>,
    pub roles: Vec<Opt>,
    pub doctors: Vec<Opt>,
}

#[derive(Template)]
#[template(path = "api_keys.html")]
pub struct KeysPage {
    pub nav: Nav,
    pub keys: Vec<KeyRow>,
    pub doctors: Vec<Opt>,
    pub new_key: String,
}

#[derive(Template)]
#[template(path = "account.html")]
pub struct AccountPage {
    pub nav: Nav,
    pub email: String,
}
