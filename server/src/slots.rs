//! Which dates and times a doctor can be booked at a centre.

use chrono::{Datelike, NaiveDate, NaiveTime};
use sqlx::MySqlPool;

use crate::util::parse_time;

const DAY_NAMES: [&str; 7] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

pub fn parse_numbers(s: &str, min: u32, max: u32) -> Result<Vec<u32>, String> {
    let mut out = Vec::new();
    for part in s.split([',', ' ']).map(str::trim).filter(|p| !p.is_empty()) {
        let n: u32 = part.parse().map_err(|_| format!("'{part}' is not a number"))?;
        if n < min || n > max {
            return Err(format!("{n} must be between {min} and {max}"));
        }
        if !out.contains(&n) {
            out.push(n);
        }
    }
    out.sort_unstable();
    Ok(out)
}

pub fn parse_times(s: &str) -> Result<Vec<NaiveTime>, String> {
    let mut out = Vec::new();
    for part in s.split([',', '\n', '\r']).map(str::trim).filter(|p| !p.is_empty()) {
        let t = parse_time(part).ok_or_else(|| format!("'{part}' is not a time (use HH:MM)"))?;
        if !out.contains(&t) {
            out.push(t);
        }
    }
    out.sort_unstable();
    Ok(out)
}

pub fn weekdays_label(s: &str) -> String {
    parse_numbers(s, 0, 6)
        .unwrap_or_default()
        .iter()
        .map(|d| DAY_NAMES[*d as usize])
        .collect::<Vec<_>>()
        .join(", ")
}

/// Does a schedule rule (weekdays + optional nth-week-of-month) cover `date`?
pub fn rule_applies(weekdays: &str, month_weeks: &str, date: NaiveDate) -> bool {
    let days = parse_numbers(weekdays, 0, 6).unwrap_or_default();
    if !days.contains(&date.weekday().num_days_from_sunday()) {
        return false;
    }
    let weeks = parse_numbers(month_weeks, 1, 5).unwrap_or_default();
    weeks.is_empty() || weeks.contains(&((date.day() - 1) / 7 + 1))
}

pub async fn is_closed(pool: &MySqlPool, doctor_id: i64, centre_id: i64, date: NaiveDate) -> sqlx::Result<bool> {
    let n: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM closed_dates WHERE closed_on = ? \
         AND (centre_id IS NULL OR centre_id = ?) AND (doctor_id IS NULL OR doctor_id = ?)",
    )
    .bind(date)
    .bind(centre_id)
    .bind(doctor_id)
    .fetch_one(pool)
    .await?;
    Ok(n > 0)
}

/// All slot start times offered on `date` (booked or not), sorted.
pub async fn slots_for(pool: &MySqlPool, doctor_id: i64, centre_id: i64, date: NaiveDate) -> sqlx::Result<Vec<NaiveTime>> {
    if is_closed(pool, doctor_id, centre_id, date).await? {
        return Ok(Vec::new());
    }
    let rules: Vec<(String, String, String)> = sqlx::query_as(
        "SELECT weekdays, month_weeks, slot_times FROM schedules WHERE doctor_id = ? AND centre_id = ? AND is_active = 1",
    )
    .bind(doctor_id)
    .bind(centre_id)
    .fetch_all(pool)
    .await?;
    let mut times: Vec<NaiveTime> = rules
        .iter()
        .filter(|(w, m, _)| rule_applies(w, m, date))
        .flat_map(|(_, _, t)| parse_times(t).unwrap_or_default())
        .collect();
    times.sort_unstable();
    times.dedup();
    Ok(times)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn d(y: i32, m: u32, day: u32) -> NaiveDate {
        NaiveDate::from_ymd_opt(y, m, day).unwrap()
    }

    #[test]
    fn green_road_skips_friday() {
        assert!(rule_applies("0,1,2,3,4,6", "", d(2026, 12, 5))); // Saturday
        assert!(!rule_applies("0,1,2,3,4,6", "", d(2026, 12, 4))); // Friday
    }

    #[test]
    fn chattogram_second_and_fourth_friday() {
        // Fridays in Dec 2026: 4, 11, 18, 25.
        assert!(!rule_applies("5", "2,4", d(2026, 12, 4)));
        assert!(rule_applies("5", "2,4", d(2026, 12, 11)));
        assert!(!rule_applies("5", "2,4", d(2026, 12, 18)));
        assert!(rule_applies("5", "2,4", d(2026, 12, 25)));
    }

    #[test]
    fn parsing() {
        assert_eq!(parse_numbers("6, 0,1", 0, 6).unwrap(), vec![0, 1, 6]);
        assert!(parse_numbers("7", 0, 6).is_err());
        assert_eq!(parse_times("17:15, 5:00 PM").unwrap().len(), 2);
        assert_eq!(weekdays_label("5"), "Fri");
    }
}
