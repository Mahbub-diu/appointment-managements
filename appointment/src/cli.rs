//! Command-line setup tasks run on the server (first admin, API keys).

use anyhow::{bail, Context, Result};
use sqlx::MySqlPool;

use crate::util::{hash_password, valid_email, MIN_PASSWORD_LEN};

fn arg(args: &[String], name: &str) -> Option<String> {
    args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned()
}

pub const USAGE: &str = "\
odc-appointment — ODC appointment server

USAGE:
  odc-appointment [serve]                      Run the web server (default)
  odc-appointment migrate                      Apply database migrations and exit
  odc-appointment create-user --email E --name N [--role admin|staff|doctor] [--doctor-id ID]
                                               Create a login (asks for the password)
  odc-appointment create-api-key --name N [--doctor-id ID]
                                               Create an API key for the sarowar site (printed once)

Configuration is read from environment variables or a .env file (see .env.example).";

pub async fn create_user(pool: &MySqlPool, args: &[String]) -> Result<()> {
    let email = arg(args, "--email").context("--email is required")?.trim().to_lowercase();
    let name = arg(args, "--name").context("--name is required")?;
    let role = arg(args, "--role").unwrap_or_else(|| "admin".into());
    let doctor_id: Option<i64> = arg(args, "--doctor-id").map(|s| s.parse()).transpose().context("--doctor-id must be a number")?;
    if !valid_email(&email) {
        bail!("invalid email");
    }
    if !matches!(role.as_str(), "admin" | "staff" | "doctor") {
        bail!("role must be admin, staff or doctor");
    }
    if role == "doctor" && doctor_id.is_none() {
        bail!("a doctor login needs --doctor-id");
    }
    // ODC_PASSWORD allows non-interactive setup; otherwise prompt without echo.
    let password = match std::env::var("ODC_PASSWORD") {
        Ok(p) => p,
        Err(_) => {
            let p = rpassword::prompt_password("Password: ")?;
            let again = rpassword::prompt_password("Repeat password: ")?;
            if p != again {
                bail!("passwords do not match");
            }
            p
        }
    };
    if password.chars().count() < MIN_PASSWORD_LEN {
        bail!("password must be at least {MIN_PASSWORD_LEN} characters");
    }
    sqlx::query("INSERT INTO users (name, email, password_hash, role, doctor_id) VALUES (?, ?, ?, ?, ?)")
        .bind(name.trim())
        .bind(&email)
        .bind(hash_password(&password)?)
        .bind(&role)
        .bind(doctor_id)
        .execute(pool)
        .await
        .context("could not create user (email already used?)")?;
    println!("Created {role} user {email}");
    Ok(())
}

pub async fn create_api_key(pool: &MySqlPool, args: &[String]) -> Result<()> {
    let name = arg(args, "--name").context("--name is required")?;
    let doctor_id: i64 = match arg(args, "--doctor-id") {
        Some(s) => s.parse().context("--doctor-id must be a number")?,
        None => sqlx::query_scalar("SELECT id FROM doctors ORDER BY id LIMIT 1")
            .fetch_optional(pool)
            .await?
            .context("no doctor exists yet")?,
    };
    let (key, _) = crate::admin::insert_api_key(pool, name.trim(), doctor_id).await?;
    println!("API key (shown only once, store it in the sarowar proxy config):\n{key}");
    Ok(())
}
