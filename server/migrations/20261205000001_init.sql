-- ODC appointment system: initial schema.
-- All DATETIME columns are stored in UTC; dates and times of an appointment are clinic-local (Asia/Dhaka).

CREATE TABLE doctors (
  id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  slug       VARCHAR(80)  NOT NULL,
  title      VARCHAR(200) NOT NULL DEFAULT '',
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_doctor_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE centres (
  id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(40)  NOT NULL,
  name       VARCHAR(150) NOT NULL,
  address    VARCHAR(255) NOT NULL DEFAULT '',
  phone      VARCHAR(40)  NOT NULL DEFAULT '',
  sort_order INT          NOT NULL DEFAULT 0,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  UNIQUE KEY uq_centre_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- weekdays: comma list, 0 = Sunday ... 6 = Saturday (same as JavaScript Date.getDay()).
-- month_weeks: optional comma list of "nth weekday of the month" (e.g. "2,4" = 2nd and 4th).
-- slot_times: comma list of HH:MM start times.
CREATE TABLE schedules (
  id          BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  doctor_id   BIGINT      NOT NULL,
  centre_id   BIGINT      NOT NULL,
  weekdays    VARCHAR(20) NOT NULL,
  month_weeks VARCHAR(20) NOT NULL DEFAULT '',
  slot_times  TEXT        NOT NULL,
  is_active   TINYINT(1)  NOT NULL DEFAULT 1,
  created_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_sched (doctor_id, centre_id),
  CONSTRAINT fk_sched_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_sched_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A NULL centre_id / doctor_id means "all".
CREATE TABLE closed_dates (
  id        BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  closed_on DATE         NOT NULL,
  centre_id BIGINT       NULL,
  doctor_id BIGINT       NULL,
  reason    VARCHAR(200) NOT NULL DEFAULT '',
  KEY ix_closed_on (closed_on),
  CONSTRAINT fk_closed_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE,
  CONSTRAINT fk_closed_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE appointments (
  id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ref_code         VARCHAR(20)  NOT NULL,
  doctor_id        BIGINT       NOT NULL,
  centre_id        BIGINT       NOT NULL,
  appointment_date DATE         NOT NULL,
  appointment_time TIME         NOT NULL,
  patient_name     VARCHAR(120) NOT NULL,
  mobile           VARCHAR(15)  NOT NULL,
  email            VARCHAR(150) NULL,
  dob              DATE         NULL,
  gender           VARCHAR(10)  NOT NULL,
  status           VARCHAR(20)  NOT NULL DEFAULT 'pending',
  source           VARCHAR(10)  NOT NULL DEFAULT 'web',
  notes            TEXT         NULL,
  client_ip        VARCHAR(45)  NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- 1 while the booking holds its slot, NULL once cancelled, so a cancelled slot can be booked again.
  active_slot      TINYINT GENERATED ALWAYS AS (IF(status = 'cancelled', NULL, 1)) STORED,
  UNIQUE KEY uq_ref (ref_code),
  UNIQUE KEY uq_slot (doctor_id, appointment_date, appointment_time, active_slot),
  KEY ix_date_status (appointment_date, status),
  KEY ix_mobile (mobile),
  KEY ix_created (created_at),
  CONSTRAINT fk_appt_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
  CONSTRAINT fk_appt_centre FOREIGN KEY (centre_id) REFERENCES centres (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- role: admin (everything), staff (all appointments), doctor (own appointments only).
CREATE TABLE users (
  id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(10)  NOT NULL,
  doctor_id     BIGINT       NULL,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  last_login_at DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_email (email),
  CONSTRAINT fk_user_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Only the SHA-256 of the session token is stored.
CREATE TABLE sessions (
  token_hash CHAR(64)     NOT NULL PRIMARY KEY,
  user_id    BIGINT       NOT NULL,
  csrf_token CHAR(64)     NOT NULL,
  ip         VARCHAR(45)  NOT NULL DEFAULT '',
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME     NOT NULL,
  KEY ix_sess_expires (expires_at),
  CONSTRAINT fk_sess_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_attempts (
  id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(150) NOT NULL,
  ip         VARCHAR(45)  NOT NULL,
  success    TINYINT(1)   NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_la_email (email, created_at),
  KEY ix_la_ip (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Only the SHA-256 of the API key is stored; the key itself is shown once when created.
CREATE TABLE api_clients (
  id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(120) NOT NULL,
  key_prefix   VARCHAR(16)  NOT NULL,
  key_hash     CHAR(64)     NOT NULL,
  doctor_id    BIGINT       NOT NULL,
  is_active    TINYINT(1)   NOT NULL DEFAULT 1,
  last_used_at DATETIME     NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_api_key (key_hash),
  CONSTRAINT fk_api_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
  id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT      NULL,
  action     VARCHAR(50) NOT NULL,
  entity     VARCHAR(30) NOT NULL,
  entity_id  BIGINT      NULL,
  details    TEXT        NOT NULL,
  ip         VARCHAR(45) NOT NULL DEFAULT '',
  created_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_audit_entity (entity, entity_id),
  KEY ix_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed data matching the current sarowar booking form.
INSERT INTO doctors (name, slug, title)
VALUES ('Dr. Sarwer Biplob', 'sarwer-biplob', 'Oral & Maxillofacial Surgeon');

INSERT INTO centres (code, name, address, phone, sort_order) VALUES
  ('greenroad',  'ODC Green Road', 'RH Home Centre, Room 667 & 668 (6th floor), Green Road, Dhaka', '01777 515 333', 1),
  ('chattogram', 'ODC Chattogram', 'Rupayan Alif Meem Tower, Chatteshwari Mor, Chattogram',          '01328 99889',   2);

-- Green Road: Saturday to Thursday, 5:00 PM to 8:15 PM every 15 minutes.
INSERT INTO schedules (doctor_id, centre_id, weekdays, month_weeks, slot_times)
SELECT d.id, c.id, '0,1,2,3,4,6', '',
       '17:00,17:15,17:30,17:45,18:00,18:15,18:30,18:45,19:00,19:15,19:30,19:45,20:00,20:15'
FROM doctors d, centres c WHERE d.slug = 'sarwer-biplob' AND c.code = 'greenroad';

-- Chattogram: 2nd and 4th Friday of the month.
INSERT INTO schedules (doctor_id, centre_id, weekdays, month_weeks, slot_times)
SELECT d.id, c.id, '5', '2,4',
       '09:00,09:30,10:00,10:30,11:00,11:30,12:00,14:30,15:00,15:30,16:00,16:30,17:00,17:30'
FROM doctors d, centres c WHERE d.slug = 'sarwer-biplob' AND c.code = 'chattogram';
