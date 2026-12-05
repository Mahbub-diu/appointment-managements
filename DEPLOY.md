# ODC appointment system: setup and deploy

```
patient's browser on sarwerbiplob.com (cPanel)          VPS (Ubuntu)
  index.html booking form ──── HTTPS + CORS ─────► Nginx :443 ─► odc-appointment :8080 ─► MySQL
                                                   appointment.myodcclinic.com/api/v1
staff ───────────────────────────────────────────► appointment.myodcclinic.com/login, /admin
```

- `appointment/`: the appointment system (Rust source). **Never copy it to the VPS.** Only the compiled binary goes there.
- `deploy/`: systemd unit and Nginx config.
- `sarowar/`: the public site. Only the booking `<script>` in `index.html` changed; no PHP is needed.

## 1. Get the binary

Every push to `master` runs GitHub Actions (**Actions → build → latest run → Artifacts**)
and produces `odc-appointment-linux-x86_64.zip` with a static Linux binary and its SHA-256.

## 2. One-time VPS setup (Ubuntu 22.04/24.04)

```bash
sudo apt update && sudo apt install -y nginx mariadb-server certbot python3-certbot-nginx
sudo mysql_secure_installation

# Database and a dedicated DB user
sudo mysql -e "CREATE DATABASE odc_appointments CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE USER 'odc_app'@'127.0.0.1' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';
  GRANT ALL PRIVILEGES ON odc_appointments.* TO 'odc_app'@'127.0.0.1'; FLUSH PRIVILEGES;"

# System user with no shell and no home
sudo useradd --system --no-create-home --shell /usr/sbin/nologin odc

# Folders: binary readable/executable only by root and the odc group
sudo install -d -o root -g odc -m 0750 /opt/odc-appointment /etc/odc-appointment

# Config (copy appointment/.env.example, fill in the DB password)
sudo nano /etc/odc-appointment/env
sudo chown root:odc /etc/odc-appointment/env && sudo chmod 0640 /etc/odc-appointment/env
```

Upload the binary (from your PC):

```bash
scp odc-appointment user@VPS:/tmp/
# on the VPS
sudo install -o root -g odc -m 0750 /tmp/odc-appointment /opt/odc-appointment/odc-appointment && rm /tmp/odc-appointment
```

Create the first admin and allow the website to book:

```bash
cd /tmp
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment migrate
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment \
     create-user --email you@example.com --name "Your Name" --role admin      # asks for a password
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment \
     create-api-key --name "sarwerbiplob.com" --doctor-id 1 \
     --origin "https://sarwerbiplob.com,https://www.sarwerbiplob.com"
```

(This can also be done later in **Admin → Websites & API**.)

### Import the old system's data

Export the old database from cPanel phpMyAdmin (`myodccli_appointment` → Export → SQL), copy the
file to the VPS, then:

```bash
sudo mysql -e "CREATE DATABASE odc_legacy; GRANT SELECT ON odc_legacy.* TO 'odc_app'@'127.0.0.1';"
sudo mysql odc_legacy < /tmp/myodccli_appointment.sql
# Preview first: prints what would be imported, saves nothing
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment \
     import-legacy --from "mysql://odc_app:CHANGE_ME_STRONG_PASSWORD@127.0.0.1/odc_legacy" --dry-run
# Then for real
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment \
     import-legacy --from "mysql://odc_app:CHANGE_ME_STRONG_PASSWORD@127.0.0.1/odc_legacy"
sudo shred -u /tmp/myodccli_appointment.sql
```

What it does:

- Doctors, staff logins (`admins`) and appointments with their patients are copied. Old logins keep
  their old passwords (upgraded to Argon2 at first login); everyone should change theirs under **Account**.
- Old statuses: Pending → Pending, Approved → Confirmed, Cancelled → Cancelled. Booking refs are `ODC-L<old id>`.
  Procedures and "status changed by" are kept in the appointment notes.
- Rows without a real date (`0000-00-00`) are skipped and listed. Old double bookings are kept as they were;
  new bookings still can't take a slot that is already booked.
- Running it again only adds what is new, so on switch-over day you can export again, reload `odc_legacy`
  and re-run to pick up bookings made in the old system in the meantime.

When the new system is live: `sudo mysql -e "DROP DATABASE odc_legacy"`. The dump contains patient data;
never put it in git or leave copies lying around.

Service and web server:

```bash
sudo cp deploy/odc-appointment.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now odc-appointment
sudo systemctl status odc-appointment      # should be active (running)

sudo cp deploy/nginx-appointment.conf /etc/nginx/sites-available/appointment.myodcclinic.com
sudo ln -s /etc/nginx/sites-available/appointment.myodcclinic.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Point the DNS **A record** of `appointment.myodcclinic.com` to the VPS IP, then:

```bash
sudo certbot --nginx -d appointment.myodcclinic.com
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable   # MySQL and :8080 stay closed
```

Open `https://appointment.myodcclinic.com/login`.

## 2b. VPS with CyberPanel / OpenLiteSpeed instead of Nginx

If ports 80/443 are already served by CyberPanel (OpenLiteSpeed), skip the Nginx and certbot
steps above and put the app behind LiteSpeed instead. Everything else in section 2 (database,
`odc` user, binary, env file, migrate, create-user, systemd) stays the same, with these differences:

1. **Pick a free port.** 8080 is often taken on these servers. Check with `sudo ss -ltnp | grep 8095`
   (no output means free) and set in `/etc/odc-appointment/env`:
   ```
   BIND_ADDR=127.0.0.1:8095
   TRUST_PROXY=true
   ```
   Start it: `sudo systemctl enable --now odc-appointment`, then
   `curl -s "http://127.0.0.1:8095/api/v1/booked?centre=greenroad&from=2026-01-01&to=2026-01-02"`
   should answer `{"status":"error","code":"unauthorized",...}`. That error is expected because the request has no website address.
2. **Database:** CyberPanel already runs MariaDB. Create `odc_appointments` and `odc_app` with the
   `sudo mysql -e ...` command from section 2 (or in CyberPanel → Databases).
3. **Website:** CyberPanel → Websites → Create Website `appointment.myodcclinic.com` (skip if it exists),
   then Websites → List Websites → Manage → **vHost Conf**, and add at the end:
   ```
   extprocessor odcapp {
     type                    proxy
     address                 127.0.0.1:8095
     maxConns                100
     pcKeepAliveTimeout      60
     initTimeout             60
     retryTimeout            0
     respBuffer              0
   }
   ```
   Then **Rewrite Rules** for the same site:
   ```
   REWRITERULE ^(.*)$ HTTP://odcapp/$1 [P,L,E=PROXY-HOST:appointment.myodcclinic.com]
   ```
   Save, then **SSL → Issue SSL** for the domain, and restart LiteSpeed:
   `sudo systemctl restart lsws`.
4. **Old PHP app:** once the proxy works, every request goes to the new app. Before that, export the old
   database (for the import below), then move the old PHP files out of the site's `public_html`
   (they contain the old database password).
5. **Check from your PC:**
   ```bash
   curl -si -X OPTIONS https://appointment.myodcclinic.com/api/v1/appointments \
     -H "Origin: https://sarwerbiplob.com" -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: content-type" | grep -i "^HTTP\|access-control"
   ```
   Expect `204` and `access-control-allow-origin: https://sarwerbiplob.com`, after that address is
   added under **Admin → Websites & API**. `405`, `404` or `X-Powered-By: PHP` means LiteSpeed
   is still serving the old PHP site.

If the old system's database is on this same server, `import-legacy --from` can read it directly
(`mysql://user:pass@127.0.0.1/<old database name>`); there is no need to export and reload it.

## 3. Connect the sarowar site (cPanel)

1. Upload `sarowar/index.html` to the site. Delete the old `api-proxy.php` from the server if it is there.
2. Make sure the site's exact address (with and without `www`, whichever it uses) is listed
   under **Admin → Websites & API**. The server only answers booking requests from those addresses.
3. Open the site, pick a date: already-booked times show as grey. Make a test booking and
   check it appears in **Admin → Appointments** and the bell lights up.

The booking form calls `https://appointment.myodcclinic.com/api/v1` (set at the top of the
booking script as `API`). There is no secret on the website: the server identifies the site by
its address, checks every booking (schedule, one booking per slot, limits per phone number) and
rate-limits by the patient's IP.

If the appointment server is down, the form tells the patient and offers a WhatsApp link,
so the request is not lost.

**Keep the schedule in sync.** The booking form draws its days and time buttons from
`CENTERS`, `TIMES_C`, `dhakaDays()` and `ctgDays()` in `sarowar/index.html`, while the server
checks every booking against **Admin → Settings → Weekly schedules**. If you change the
times or days in one place, change them in the other, otherwise patients will see a time
that the server refuses (they get a clear message, but it is confusing).

## 4. Updating

```bash
scp odc-appointment user@VPS:/tmp/
sudo install -o root -g odc -m 0750 /tmp/odc-appointment /opt/odc-appointment/odc-appointment && rm /tmp/odc-appointment
sudo systemctl restart odc-appointment     # database migrations run automatically on start
```

## 5. Backups (daily, keep 30 days)

```bash
sudo install -d -m 0700 /var/backups/odc
echo '30 2 * * * root mysqldump --single-transaction odc_appointments | gzip > /var/backups/odc/odc-$(date +\%F).sql.gz && find /var/backups/odc -name "*.sql.gz" -mtime +30 -delete' \
  | sudo tee /etc/cron.d/odc-backup
```

Copy the backups off the VPS regularly (they contain patient data).

## Security notes

- Only the stripped binary is on the server; source code, templates and SQL are compiled into it.
- The DB password lives only in `/etc/odc-appointment/env` (mode 640). The database stores only
  SHA-256 hashes of API keys and session tokens, and Argon2id hashes of passwords.
- The booking API accepts browser requests only from the listed website addresses (CORS), and
  server-to-server requests only with an API key.
- Admin panel: CSRF tokens on every form, login lock after 5 failed tries per email in 15 minutes,
  HttpOnly + Secure + SameSite cookies, strict Content-Security-Policy, no caching of pages.
- Roles: **admin** (everything), **staff** (all appointments, no settings), **doctor** (own appointments only).
- One booking per doctor per time slot is enforced by a unique database index, so two patients
  can never get the same slot even if they submit at the same moment.

## Local development (Windows)

```bash
cd appointment
cp .env.example .env      # set DATABASE_URL to a local MySQL, COOKIE_SECURE=false, TRUST_PROXY=false
cargo run -- create-user --email admin@test.local --name Admin
cargo run                 # http://127.0.0.1:8080/login
cargo test
```
