use anyhow::{Context, Result};

#[derive(Clone, Debug)]
pub struct Config {
    pub database_url: String,
    pub bind: String,
    /// Send cookies with `Secure` (must be true in production behind HTTPS).
    pub cookie_secure: bool,
    /// Read the client IP from `X-Real-IP` (set by Nginx). Only enable behind a proxy.
    pub trust_proxy: bool,
    /// How many days ahead patients may book.
    pub booking_window_days: i64,
    pub session_hours: i64,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        Ok(Self {
            database_url: std::env::var("DATABASE_URL").context("DATABASE_URL is not set")?,
            bind: env_or("BIND_ADDR", "127.0.0.1:8080"),
            cookie_secure: env_or("COOKIE_SECURE", "true") == "true",
            trust_proxy: env_or("TRUST_PROXY", "true") == "true",
            booking_window_days: env_or("BOOKING_WINDOW_DAYS", "90")
                .parse()
                .context("BOOKING_WINDOW_DAYS must be a number")?,
            session_hours: env_or("SESSION_HOURS", "12")
                .parse()
                .context("SESSION_HOURS must be a number")?,
        })
    }
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key).unwrap_or_else(|_| default.to_string())
}
