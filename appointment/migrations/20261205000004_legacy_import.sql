-- Support importing the old PHP system's database (odc-appointment import-legacy).

-- Ids from the old database, so the import can be re-run without creating duplicates.
ALTER TABLE doctors      ADD COLUMN legacy_id BIGINT NULL, ADD UNIQUE KEY uq_doctor_legacy (legacy_id);
ALTER TABLE users        ADD COLUMN legacy_id BIGINT NULL, ADD UNIQUE KEY uq_user_legacy (legacy_id);
ALTER TABLE appointments ADD COLUMN legacy_id BIGINT NULL, ADD UNIQUE KEY uq_appt_legacy (legacy_id);

-- The old system let staff book the same slot twice. New bookings always get slot_seq = 1, so the
-- unique slot index still allows only one live booking per slot; imported double bookings get 2, 3, ...
ALTER TABLE appointments ADD COLUMN slot_seq TINYINT NOT NULL DEFAULT 1;
-- The doctor foreign key needs an index of its own while uq_slot is rebuilt.
ALTER TABLE appointments ADD KEY ix_appt_doctor (doctor_id);
ALTER TABLE appointments DROP INDEX uq_slot;
ALTER TABLE appointments DROP COLUMN active_slot;
ALTER TABLE appointments
  ADD COLUMN active_slot TINYINT GENERATED ALWAYS AS (IF(status = 'cancelled', NULL, slot_seq)) STORED;
ALTER TABLE appointments ADD UNIQUE KEY uq_slot (doctor_id, appointment_date, appointment_time, active_slot);
