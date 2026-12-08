-- Durable webhook idempotency and retry lease for Cloudflare Worker runtime.
CREATE TABLE IF NOT EXISTS runtime_updates (
  update_id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'processing',
  lease_until INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_runtime_updates_status_updated
  ON runtime_updates(status, updated_at);
