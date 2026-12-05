use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use argon2::password_hash::rand_core::{OsRng, RngCore};
use argon2::password_hash::SaltString;
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use axum::http::{header, HeaderMap, HeaderValue};
use chrono::{Datelike, FixedOffset, NaiveDate, NaiveDateTime, NaiveTime, Utc};
use sha2::{Digest, Sha256};

// ---------- secrets ----------

/// Hex string of `bytes` random bytes from the OS RNG.
pub fn random_token(bytes: usize) -> String {
    let mut buf = vec![0u8; bytes];
    OsRng.fill_bytes(&mut buf);
    hex::encode(buf)
}

pub fn sha256_hex(s: &str) -> String {
    hex::encode(Sha256::digest(s.as_bytes()))
}

pub fn hash_password(password: &str) -> anyhow::Result<String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| anyhow::anyhow!("password hashing failed: {e}"))
}

pub fn verify_password(password: &str, hash: &str) -> bool {
    // Hashes imported from the old PHP system are bcrypt ($2y$...); they are replaced
    // with Argon2 at the next successful login (see `is_legacy_hash`).
    if is_legacy_hash(hash) {
        return bcrypt::verify(password, hash).unwrap_or(false);
    }
    PasswordHash::new(hash)
        .map(|h| Argon2::default().verify_password(password.as_bytes(), &h).is_ok())
        .unwrap_or(false)
}

pub fn is_legacy_hash(hash: &str) -> bool {
    hash.starts_with("$2y$") || hash.starts_with("$2b$") || hash.starts_with("$2a$")
}

/// Constant-time string comparison.
pub fn ct_eq(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

pub const MIN_PASSWORD_LEN: usize = 10;

/// Booking reference such as `ODC-261205-K7M2Q`.
pub fn ref_code() -> String {
    const ALPHABET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut buf = [0u8; 5];
    OsRng.fill_bytes(&mut buf);
    let tail: String = buf.iter().map(|b| ALPHABET[*b as usize % ALPHABET.len()] as char).collect();
    format!("ODC-{}-{}", today().format("%y%m%d"), tail)
}

// ---------- time (clinic is in Asia/Dhaka, UTC+6, no DST) ----------

fn dhaka() -> FixedOffset {
    FixedOffset::east_opt(6 * 3600).expect("valid offset")
}

pub fn now_dhaka() -> NaiveDateTime {
    Utc::now().with_timezone(&dhaka()).naive_local()
}

pub fn today() -> NaiveDate {
    now_dhaka().date()
}

pub fn fmt_date(d: NaiveDate) -> String {
    d.format("%a, %d %b %Y").to_string()
}

pub fn fmt_time(t: NaiveTime) -> String {
    t.format("%-I:%M %p").to_string()
}

/// Formats a UTC timestamp from the database in Dhaka time.
pub fn fmt_utc(dt: NaiveDateTime) -> String {
    (dt + chrono::Duration::hours(6)).format("%d %b %Y, %-I:%M %p").to_string()
}

pub fn parse_date(s: &str) -> Option<NaiveDate> {
    NaiveDate::parse_from_str(s.trim(), "%Y-%m-%d").ok()
}

/// Accepts `17:00`, `17:00:00` and `5:00 PM`.
pub fn parse_time(s: &str) -> Option<NaiveTime> {
    let s = s.trim();
    NaiveTime::parse_from_str(s, "%H:%M")
        .or_else(|_| NaiveTime::parse_from_str(s, "%H:%M:%S"))
        .or_else(|_| NaiveTime::parse_from_str(&s.to_uppercase(), "%I:%M %p"))
        .ok()
}

pub fn hhmm(t: NaiveTime) -> String {
    t.format("%H:%M").to_string()
}

// ---------- input cleaning ----------

/// Bangladeshi mobile number as `01XXXXXXXXX`, accepting spaces, dashes and a +88 prefix.
pub fn normalize_mobile(s: &str) -> Option<String> {
    let digits: String = s.chars().filter(|c| c.is_ascii_digit()).collect();
    let d = match digits.strip_prefix("88") {
        Some(rest) if digits.len() == 13 => rest.to_string(),
        _ => digits,
    };
    let b = d.as_bytes();
    (d.len() == 11 && b[0] == b'0' && b[1] == b'1' && (b'3'..=b'9').contains(&b[2])).then_some(d)
}

/// Trims, drops control characters and caps the length.
pub fn clean_text(s: &str, max_chars: usize) -> String {
    s.trim().chars().filter(|c| !c.is_control() || *c == '\n').take(max_chars).collect::<String>().trim().to_string()
}

pub fn valid_email(s: &str) -> bool {
    if s.len() > 150 || s.contains(char::is_whitespace) {
        return false;
    }
    match s.split_once('@') {
        Some((local, domain)) => {
            !local.is_empty() && domain.contains('.') && !domain.starts_with('.') && !domain.ends_with('.') && !domain.contains('@')
        }
        None => false,
    }
}

pub struct PatientInput {
    pub name: String,
    pub mobile: String,
    pub email: Option<String>,
    pub dob: Option<NaiveDate>,
    pub gender: String,
}

/// A validation error with an English message (admin panel) and a Bangla one (patient site).
pub struct VErr {
    pub en: &'static str,
    pub bn: &'static str,
}

pub fn validate_patient(name: &str, mobile: &str, email: &str, dob: &str, gender: &str) -> Result<PatientInput, VErr> {
    let name = clean_text(name, 100);
    if name.chars().count() < 2 {
        return Err(VErr { en: "Enter the patient's name.", bn: "রোগীর নাম লিখুন।" });
    }
    let mobile = normalize_mobile(mobile).ok_or(VErr {
        en: "Enter a valid 11-digit mobile number starting with 01.",
        bn: "সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ সংখ্যা)।",
    })?;
    let email = email.trim().to_lowercase();
    let email = if email.is_empty() {
        None
    } else if valid_email(&email) {
        Some(email)
    } else {
        return Err(VErr { en: "The email address is not valid.", bn: "ইমেইল ঠিকানা সঠিক নয়।" });
    };
    let dob = match dob.trim() {
        "" => None,
        s => {
            let d = parse_date(s).filter(|d| *d <= today() && d.year() >= 1900);
            Some(d.ok_or(VErr { en: "The date of birth is not valid.", bn: "জন্ম তারিখ সঠিক নয়।" })?)
        }
    };
    let gender = gender.trim().to_lowercase();
    if !matches!(gender.as_str(), "male" | "female" | "other") {
        return Err(VErr { en: "Select a gender.", bn: "লিঙ্গ নির্বাচন করুন।" });
    }
    Ok(PatientInput { name, mobile, email, dob, gender })
}

// ---------- HTTP helpers ----------

pub fn get_cookie(headers: &HeaderMap, name: &str) -> Option<String> {
    headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(';'))
        .filter_map(|pair| pair.trim().split_once('='))
        .find(|(k, _)| *k == name)
        .map(|(_, v)| v.to_string())
}

pub fn set_cookie(name: &str, value: &str, max_age_secs: i64, secure: bool, same_site: &str) -> HeaderValue {
    let secure = if secure { "; Secure" } else { "" };
    HeaderValue::from_str(&format!(
        "{name}={value}; Path=/; HttpOnly; SameSite={same_site}; Max-Age={max_age_secs}{secure}"
    ))
    .expect("cookie header is ASCII")
}

pub fn request_ip(headers: &HeaderMap, peer: Option<SocketAddr>, trust_proxy: bool) -> String {
    if trust_proxy {
        if let Some(ip) = headers.get("x-real-ip").and_then(|v| v.to_str().ok()) {
            return ip.trim().chars().take(45).collect();
        }
        // LiteSpeed/CyberPanel appends the client to X-Forwarded-For; only the last entry was
        // added by our own proxy, earlier ones come from the client and can be faked.
        if let Some(ip) = headers
            .get("x-forwarded-for")
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.rsplit(',').next())
            .map(str::trim)
            .filter(|ip| !ip.is_empty())
        {
            return ip.chars().take(45).collect();
        }
    }
    peer.map(|p| p.ip().to_string()).unwrap_or_default()
}

/// Builds `a=1&b=2`, skipping empty values.
pub fn query_string(pairs: &[(&str, &str)]) -> String {
    pairs
        .iter()
        .filter(|(_, v)| !v.is_empty())
        .map(|(k, v)| format!("{k}={}", url_encode(v)))
        .collect::<Vec<_>>()
        .join("&")
}

pub fn url_encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

/// CSV cell, quoted, with spreadsheet formula injection neutralised.
pub fn csv_cell(s: &str) -> String {
    let mut s = s.replace('"', "\"\"");
    if s.starts_with(['=', '+', '-', '@', '\t', '\r']) {
        s.insert(0, '\'');
    }
    format!("\"{s}\"")
}

pub fn is_duplicate(e: &sqlx::Error, key: &str) -> bool {
    matches!(e, sqlx::Error::Database(d) if d.message().contains("Duplicate entry") && d.message().contains(key))
}

// ---------- rate limiting ----------

/// Simple in-memory sliding-window limiter (one process, so this is enough).
#[derive(Default)]
pub struct RateLimiter {
    hits: Mutex<HashMap<String, Vec<Instant>>>,
}

impl RateLimiter {
    pub fn allow(&self, key: &str, max: usize, window: Duration) -> bool {
        let now = Instant::now();
        let mut map = self.hits.lock().unwrap_or_else(|e| e.into_inner());
        if map.len() > 10_000 {
            map.retain(|_, v| v.last().is_some_and(|t| now.duration_since(*t) < Duration::from_secs(3600)));
        }
        let hits = map.entry(key.to_string()).or_default();
        hits.retain(|t| now.duration_since(*t) < window);
        if hits.len() >= max {
            return false;
        }
        hits.push(now);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn client_ip_behind_proxy() {
        let peer: Option<SocketAddr> = "127.0.0.1:5000".parse().ok();
        let mut h = HeaderMap::new();
        assert_eq!(request_ip(&h, peer, true), "127.0.0.1");
        h.insert("x-forwarded-for", "6.6.6.6, 103.4.5.6".parse().unwrap());
        assert_eq!(request_ip(&h, peer, true), "103.4.5.6");
        assert_eq!(request_ip(&h, peer, false), "127.0.0.1");
        h.insert("x-real-ip", "103.9.9.9".parse().unwrap());
        assert_eq!(request_ip(&h, peer, true), "103.9.9.9");
    }

    #[test]
    fn mobile() {
        assert_eq!(normalize_mobile("01712-345678").as_deref(), Some("01712345678"));
        assert_eq!(normalize_mobile("+8801712345678").as_deref(), Some("01712345678"));
        assert_eq!(normalize_mobile("01212345678"), None);
        assert_eq!(normalize_mobile("0171234567"), None);
    }

    #[test]
    fn times() {
        assert_eq!(parse_time("5:00 PM"), NaiveTime::from_hms_opt(17, 0, 0));
        assert_eq!(parse_time("9:30 am"), NaiveTime::from_hms_opt(9, 30, 0));
        assert_eq!(parse_time("17:15"), NaiveTime::from_hms_opt(17, 15, 0));
        assert_eq!(fmt_time(NaiveTime::from_hms_opt(17, 0, 0).unwrap()), "5:00 PM");
    }

    #[test]
    fn csv() {
        assert_eq!(csv_cell("=HYPERLINK(1)"), "\"'=HYPERLINK(1)\"");
        assert_eq!(csv_cell("a\"b"), "\"a\"\"b\"");
    }

    #[test]
    fn passwords() {
        let h = hash_password("correct horse").unwrap();
        assert!(verify_password("correct horse", &h));
        assert!(!verify_password("wrong", &h));
        // bcrypt hash as written by PHP password_hash("secret", PASSWORD_BCRYPT)
        let php = bcrypt::hash_with_result("secret", 4).unwrap().format_for_version(bcrypt::Version::TwoY);
        assert!(is_legacy_hash(&php));
        assert!(verify_password("secret", &php));
        assert!(!verify_password("Secret", &php));
    }
}
