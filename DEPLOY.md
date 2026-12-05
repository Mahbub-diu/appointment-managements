# ODC appointment system: setup and deploy

```
patient ─► sarwerbiplob.com (cPanel)                    VPS (Ubuntu)
           index.html booking form ─► api-proxy.php ──► Nginx :443 ─► odc-appointment :8080 ─► MySQL
                                       (holds API key)   appointment.myodcclinic.com
staff   ─────────────────────────────────────────────►  /login, /admin
```

- `appointment/`: the appointment system (Rust source). **Never copy it to the VPS.** Only the compiled binary goes there.
- `deploy/`: systemd unit and Nginx config.
- `sarowar/`: the public site. Only the booking `<script>` and `api-proxy.php` changed.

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

Create the first admin and the API key for the site:

```bash
cd /tmp
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment migrate
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment \
     create-user --email you@example.com --name "Your Name" --role admin      # asks for a password
sudo -u odc env ODC_ENV_FILE=/etc/odc-appointment/env /opt/odc-appointment/odc-appointment \
     create-api-key --name "sarwerbiplob.com" --doctor-id 1                   # prints the key ONCE
```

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

## 3. Connect the sarowar site (cPanel)

1. Upload `sarowar/index.html` and `sarowar/api-proxy.php` to the site.
2. In cPanel File Manager create **`odc-api-config.php` one folder above `public_html`**
   (for example `/home/sarwerbi/odc-api-config.php`), so it can never be downloaded:

   ```php
   <?php
   return [
       'api_base' => 'https://appointment.myodcclinic.com/api/v1',
       'api_key'  => 'odc_…the key printed by create-api-key…',
   ];
   ```
3. Open the site, pick a date: already-booked times show as grey. Make a test booking and
   check it appears in **Admin → Appointments**.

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
- API key and DB password live only in `/etc/odc-appointment/env` (mode 640) and in
  `odc-api-config.php` outside `public_html`. The database stores only SHA-256 hashes of API keys
  and session tokens, and Argon2id hashes of passwords.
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
