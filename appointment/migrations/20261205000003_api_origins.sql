-- Websites allowed to call the booking API directly from the browser (CORS), comma separated,
-- e.g. "https://sarwerbiplob.com,https://www.sarwerbiplob.com". Empty = key-only client.
ALTER TABLE api_clients ADD COLUMN allowed_origins VARCHAR(500) NOT NULL DEFAULT '';
