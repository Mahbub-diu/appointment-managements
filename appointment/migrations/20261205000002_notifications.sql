-- When each user last opened their notifications; website bookings created after this are "unread".
ALTER TABLE users ADD COLUMN notifications_seen_at DATETIME NULL;

-- Fast lookups of recent website bookings for the notification bell.
CREATE INDEX ix_source_created ON appointments (source, created_at);
