//! `import-legacy`: copies doctors, staff logins and appointments from the old PHP system's
//! database (myodccli_appointment) into this one. Safe to run more than once: rows already
//! imported (matched by `legacy_id`) are skipped.

use std::collections::HashMap;

use anyhow::{bail, Context, Result};
use chrono::{Datelike, DateTime, NaiveDate, NaiveDateTime, NaiveTime};
use sqlx::mysql::MySqlPoolOptions;
use sqlx::{MySql, MySqlPool, Transaction};

use crate::util::{clean_text, normalize_mobile, valid_email};

#[derive(sqlx::FromRow)]
struct OldDoctor {
    id: i64,
    name: Option<String>,
    slug: Option<String>,
}

#[derive(sqlx::FromRow)]
struct OldAdmin {
    id: i64,
    email: Option<String>,
    password_hash: Option<String>,
    role: Option<String>,
    doctor_id: Option<i64>,
}

#[derive(sqlx::FromRow)]
struct OldAppt {
    id: i64,
    doctor_id: i64,
    appt_date: Option<String>,
    appt_time: Option<String>,
    centre: Option<String>,
    status: Option<String>,
    changed_by: Option<String>,
    changed_at: Option<String>,
    sms_response: Option<String>,
    name: Option<String>,
    email: Option<String>,
    dob: Option<String>,
    gender: Option<String>,
    mobile: Option<String>,
}

#[derive(Default)]
pub struct Report {
    pub doctors: usize,
    pub users: usize,
    pub appointments: usize,
    pub already: usize,
    pub skipped_bad_date: Vec<i64>,
    pub double_booked: usize,
    pub bad_mobile: usize,
}

pub async fn run(pool: &MySqlPool, args: &[String]) -> Result<()> {
    let from = args
        .iter()
        .position(|a| a == "--from")
        .and_then(|i| args.get(i + 1))
        .cloned()
        .or_else(|| std::env::var("LEGACY_DATABASE_URL").ok())
        .context("--from mysql://user:pass@127.0.0.1/old_database is required")?;
    let dry_run = args.iter().any(|a| a == "--dry-run");
    let old = MySqlPoolOptions::new().max_connections(2).connect(&from).await.context("cannot connect to the old database")?;

    let mut tx = pool.begin().await?;
    let report = import(&old, &mut tx).await?;
    if dry_run {
        tx.rollback().await?;
        println!("DRY RUN — nothing was saved.");
    } else {
        tx.commit().await?;
    }
    println!("Doctors imported:       {}", report.doctors);
    println!("Logins imported:        {}", report.users);
    println!("Appointments imported:  {}", report.appointments);
    println!("Already imported before: {}", report.already);
    println!("Double-booked slots kept as in the old system: {}", report.double_booked);
    println!("Mobile numbers that are not valid BD numbers (kept as typed): {}", report.bad_mobile);
    if !report.skipped_bad_date.is_empty() {
        println!(
            "Skipped (no valid date in the old data), old ids: {}",
            report.skipped_bad_date.iter().map(|i| i.to_string()).collect::<Vec<_>>().join(", ")
        );
    }
    if report.users > 0 {
        println!("Imported logins keep their old passwords. Ask everyone to change it under Account after logging in.");
    }
    Ok(())
}

async fn import(old: &MySqlPool, tx: &mut Transaction<'_, MySql>) -> Result<Report> {
    let mut r = Report::default();
    let doctors = import_doctors(old, tx, &mut r).await?;
    import_users(old, tx, &doctors, &mut r).await?;
    import_appointments(old, tx, &doctors, &mut r).await?;
    Ok(r)
}

/// Old doctor names look like "Dr. X<br><br>Specialty<br>Degrees".
fn split_doctor_name(raw: &str) -> (String, String) {
    let parts: Vec<String> = raw
        .split("<br>")
        .map(|p| clean_text(&strip_tags(p), 200))
        .filter(|p| !p.is_empty())
        .collect();
    let name = parts.first().cloned().unwrap_or_else(|| "Doctor".into());
    let title = parts.get(1..).map(|t| t.join(", ")).unwrap_or_default();
    (clean_text(&name, 120), clean_text(&title, 200))
}

fn strip_tags(s: &str) -> String {
    let mut out = String::new();
    let mut in_tag = false;
    for c in s.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    out
}

async fn import_doctors(old: &MySqlPool, tx: &mut Transaction<'_, MySql>, r: &mut Report) -> Result<HashMap<i64, i64>> {
    let rows: Vec<OldDoctor> = sqlx::query_as("SELECT id, name, slug FROM doctors ORDER BY id").fetch_all(old).await?;
    let mut map = HashMap::new();
    for d in rows {
        if let Some(id) = sqlx::query_scalar::<_, i64>("SELECT id FROM doctors WHERE legacy_id = ?").bind(d.id).fetch_optional(&mut **tx).await? {
            map.insert(d.id, id);
            continue;
        }
        let slug = d.slug.unwrap_or_default().trim().trim_start_matches("dr_").replace('_', "-");
        let slug = if slug.is_empty() { format!("doctor-{}", d.id) } else { slug.chars().take(80).collect() };
        // The doctor this system was seeded with is the same person as the old system's main doctor.
        let existing: Option<i64> = sqlx::query_scalar("SELECT id FROM doctors WHERE slug = ? AND legacy_id IS NULL")
            .bind(&slug)
            .fetch_optional(&mut **tx)
            .await?;
        let id = match existing {
            Some(id) => {
                sqlx::query("UPDATE doctors SET legacy_id = ? WHERE id = ?").bind(d.id).bind(id).execute(&mut **tx).await?;
                id
            }
            None => {
                let (name, title) = split_doctor_name(&d.name.unwrap_or_default());
                let res = sqlx::query("INSERT INTO doctors (name, slug, title, legacy_id) VALUES (?, ?, ?, ?)")
                    .bind(name)
                    .bind(&slug)
                    .bind(title)
                    .bind(d.id)
                    .execute(&mut **tx)
                    .await?;
                r.doctors += 1;
                res.last_insert_id() as i64
            }
        };
        map.insert(d.id, id);
    }
    Ok(map)
}

async fn import_users(old: &MySqlPool, tx: &mut Transaction<'_, MySql>, doctors: &HashMap<i64, i64>, r: &mut Report) -> Result<()> {
    let rows: Vec<OldAdmin> = sqlx::query_as("SELECT id, email, password_hash, role, doctor_id FROM admins ORDER BY id").fetch_all(old).await?;
    for u in rows {
        let email = u.email.unwrap_or_default().trim().to_lowercase();
        let hash = u.password_hash.unwrap_or_default();
        if !valid_email(&email) || !crate::util::is_legacy_hash(&hash) {
            continue;
        }
        let taken: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users WHERE legacy_id = ? OR email = ?")
            .bind(u.id)
            .bind(&email)
            .fetch_one(&mut **tx)
            .await?;
        if taken > 0 {
            continue;
        }
        let doctor_id = u.doctor_id.and_then(|d| doctors.get(&d).copied());
        let role = if u.role.as_deref() == Some("doctor") && doctor_id.is_some() { "doctor" } else { "admin" };
        let local = email.split('@').next().unwrap_or("");
        let name: String = local.split(['.', '_', '-']).filter(|w| !w.is_empty()).map(capitalize).collect::<Vec<_>>().join(" ");
        sqlx::query("INSERT INTO users (name, email, password_hash, role, doctor_id, legacy_id) VALUES (?, ?, ?, ?, ?, ?)")
            .bind(if name.is_empty() { email.clone() } else { name })
            .bind(&email)
            .bind(&hash)
            .bind(role)
            .bind(if role == "doctor" { doctor_id } else { None })
            .bind(u.id)
            .execute(&mut **tx)
            .await?;
        r.users += 1;
    }
    Ok(())
}

fn capitalize(w: &str) -> String {
    let mut c = w.chars();
    c.next().map(|f| f.to_uppercase().chain(c).collect()).unwrap_or_default()
}

fn parse_date(s: &Option<String>) -> Option<NaiveDate> {
    NaiveDate::parse_from_str(s.as_deref()?.trim(), "%Y-%m-%d").ok().filter(|d| d.year() >= 1900)
}

/// Old numbers were sometimes typed without the leading 0 ("1712345678").
pub fn legacy_mobile(raw: &str) -> (String, bool) {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    let fixed = if digits.len() == 10 && digits.starts_with('1') { format!("0{digits}") } else { digits.clone() };
    match normalize_mobile(&fixed) {
        Some(m) => (m, true),
        None => (digits.chars().take(15).collect(), false),
    }
}

/// When the booking was made: the old system kept no creation time, so use the earliest
/// timestamp it left behind (SMS id "odc_<unix>", or the status change time, which is Dhaka time).
fn guess_created(a: &OldAppt, date: NaiveDate) -> NaiveDateTime {
    let from_sms = a.sms_response.as_deref().and_then(|s| {
        let i = s.find("odc_")? + 4;
        let n: String = s[i..].chars().take_while(|c| c.is_ascii_digit()).collect();
        DateTime::from_timestamp(n.parse().ok()?, 0).map(|d| d.naive_utc())
    });
    let from_change = a
        .changed_at
        .as_deref()
        .and_then(|s| NaiveDateTime::parse_from_str(s, "%Y-%m-%d %H:%M:%S").ok())
        .map(|d| d - chrono::Duration::hours(6));
    let fallback = date.and_time(NaiveTime::MIN) - chrono::Duration::hours(6);
    let now = chrono::Utc::now().naive_utc();
    [from_sms, from_change].into_iter().flatten().min().unwrap_or(fallback).min(now)
}

async fn import_appointments(
    old: &MySqlPool,
    tx: &mut Transaction<'_, MySql>,
    doctors: &HashMap<i64, i64>,
    r: &mut Report,
) -> Result<()> {
    let centres: HashMap<String, i64> =
        sqlx::query_as::<_, (String, i64)>("SELECT code, id FROM centres").fetch_all(&mut **tx).await?.into_iter().collect();
    let (Some(&dhaka), Some(&ctg)) = (centres.get("greenroad"), centres.get("chattogram")) else {
        bail!("centres 'greenroad' and 'chattogram' must exist");
    };

    let mut procedures: HashMap<i64, Vec<String>> = HashMap::new();
    let rows: Vec<(i64, String)> = sqlx::query_as(
        "SELECT ap.appointment_id, p.procedure_name FROM appointment_procedures ap \
         JOIN procedures p ON p.id = ap.procedure_id ORDER BY ap.id",
    )
    .fetch_all(old)
    .await
    .unwrap_or_default();
    for (id, name) in rows {
        procedures.entry(id).or_default().push(name);
    }

    let rows: Vec<OldAppt> = sqlx::query_as(
        "SELECT a.id, a.doctor_id, CAST(a.appointment_date AS CHAR) AS appt_date, CAST(a.appointment_time AS CHAR) AS appt_time, \
         a.centre, CAST(a.status AS CHAR) AS status, a.status_changed_by AS changed_by, \
         CAST(a.status_changed_at AS CHAR) AS changed_at, a.sms_response, \
         p.name, p.email, CAST(p.dob AS CHAR) AS dob, CAST(p.gender AS CHAR) AS gender, p.mobile \
         FROM appointments a JOIN patients p ON p.id = a.patient_id ORDER BY a.id",
    )
    .fetch_all(old)
    .await?;

    for a in rows {
        let done: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM appointments WHERE legacy_id = ?").bind(a.id).fetch_one(&mut **tx).await?;
        if done > 0 {
            r.already += 1;
            continue;
        }
        let Some(doctor_id) = doctors.get(&a.doctor_id).copied() else { continue };
        let Some(date) = parse_date(&a.appt_date).filter(|d| d.year() >= 2020) else {
            r.skipped_bad_date.push(a.id);
            continue;
        };
        let time = a
            .appt_time
            .as_deref()
            .and_then(|t| NaiveTime::parse_from_str(t.trim(), "%H:%M:%S").ok())
            .unwrap_or(NaiveTime::MIN);
        let centre_id = if a.centre.as_deref() == Some("chittagong") { ctg } else { dhaka };
        let status = match a.status.as_deref() {
            Some("Approved") => "confirmed",
            Some("Cancelled") => "cancelled",
            _ => "pending",
        };
        let name = clean_text(a.name.as_deref().unwrap_or(""), 120);
        let (mobile, mobile_ok) = legacy_mobile(a.mobile.as_deref().unwrap_or(""));
        if !mobile_ok {
            r.bad_mobile += 1;
        }
        let email = a.email.as_deref().map(|e| e.trim().to_lowercase()).filter(|e| valid_email(e));
        let gender = match a.gender.as_deref() {
            Some("Male") => "male",
            Some("Female") => "female",
            Some("Other") => "other",
            _ => "",
        };

        let mut notes = vec![format!("Imported from the old system (#{}).", a.id)];
        if let Some(p) = procedures.get(&a.id) {
            notes.push(format!("Procedures: {}", p.join(", ")));
        }
        if let (Some(by), Some(at)) = (a.changed_by.as_deref().filter(|b| !b.trim().is_empty()), a.changed_at.as_deref()) {
            notes.push(format!("Status last changed by {} on {}.", clean_text(by, 60), at));
        }
        if mobile.is_empty() {
            notes.push("No mobile number in the old system.".into());
        } else if !mobile_ok {
            notes.push("Mobile number as typed in the old system (not a valid BD number).".into());
        }

        // The old system allowed two live bookings on one slot; give extra ones their own place.
        let slot_seq: i64 = if status == "cancelled" {
            1
        } else {
            let used: Option<i64> = sqlx::query_scalar(
                "SELECT MAX(slot_seq) FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? \
                 AND status <> 'cancelled'",
            )
            .bind(doctor_id)
            .bind(date)
            .bind(time)
            .fetch_one(&mut **tx)
            .await?;
            used.map(|u| u + 1).unwrap_or(1)
        };
        if slot_seq > 1 {
            r.double_booked += 1;
        }

        sqlx::query(
            "INSERT INTO appointments (ref_code, doctor_id, centre_id, appointment_date, appointment_time, patient_name, mobile, \
             email, dob, gender, status, source, notes, created_at, legacy_id, slot_seq) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'import', ?, ?, ?, ?)",
        )
        .bind(format!("ODC-L{:05}", a.id))
        .bind(doctor_id)
        .bind(centre_id)
        .bind(date)
        .bind(time)
        .bind(if name.is_empty() { "(no name)".to_string() } else { name })
        .bind(mobile)
        .bind(email)
        .bind(parse_date(&a.dob))
        .bind(gender)
        .bind(status)
        .bind(notes.join("\n"))
        .bind(guess_created(&a, date))
        .bind(a.id)
        .bind(slot_seq)
        .execute(&mut **tx)
        .await
        .with_context(|| format!("old appointment #{}", a.id))?;
        r.appointments += 1;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doctor_names() {
        assert_eq!(
            split_doctor_name("Dr. Sumaiya Sharmin<br><br>Pedodontist"),
            ("Dr. Sumaiya Sharmin".to_string(), "Pedodontist".to_string())
        );
        assert_eq!(split_doctor_name("Dr. X").1, "");
    }

    #[test]
    fn mobiles() {
        assert_eq!(legacy_mobile("1712345678"), ("01712345678".to_string(), true));
        assert_eq!(legacy_mobile("01712345678"), ("01712345678".to_string(), true));
        assert_eq!(legacy_mobile("8801712345678"), ("01712345678".to_string(), true));
        assert!(!legacy_mobile("Sayed Hasan").1);
        assert!(!legacy_mobile("190707083").1);
    }
}
