-- Aral schema ported from serverless/schema.js.
-- Keep column names and timestamp units compatible with the Telegram Serverless schema.
CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY,
  username TEXT,
  first_name TEXT,
  last_name TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  blocked INTEGER NOT NULL DEFAULT 0,
  started INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER DEFAULT (unixepoch()),
  last_seen INTEGER DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_users_role_user_id ON users(role, user_id);

CREATE TABLE IF NOT EXISTS channel_admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  channel_key TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_channel_admins_channel_user_id ON channel_admins(channel_key, id, user_id);
CREATE INDEX IF NOT EXISTS idx_channel_admins_user_channel ON channel_admins(user_id, channel_key);

CREATE TABLE IF NOT EXISTS channels (
  key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  link TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  work_start TEXT DEFAULT '00:00',
  work_end TEXT DEFAULT '23:59'
);

CREATE TABLE IF NOT EXISTS shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel_key TEXT NOT NULL,
  admin_id INTEGER NOT NULL,
  shift_date TEXT NOT NULL,
  start_hm TEXT NOT NULL,
  end_hm TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
);
CREATE INDEX IF NOT EXISTS idx_shifts_admin_channel_status ON shifts(admin_id, channel_key, status);
CREATE INDEX IF NOT EXISTS idx_shifts_admin_status_id ON shifts(admin_id, status, id);
CREATE INDEX IF NOT EXISTS idx_shifts_channel_id ON shifts(channel_key, id);
CREATE INDEX IF NOT EXISTS idx_shifts_channel_status_id ON shifts(channel_key, status, id);
CREATE INDEX IF NOT EXISTS idx_shifts_channel_date_status_id ON shifts(channel_key, shift_date, status, id);
CREATE INDEX IF NOT EXISTS idx_shifts_admin_date_status_id ON shifts(admin_id, shift_date, status, id);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  channel_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reject_reason TEXT,
  reviewed_by INTEGER,
  submitted_at INTEGER DEFAULT (unixepoch()),
  reviewed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_messages_reviewer_channel_id ON messages(reviewed_by, channel_key, id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id_id ON messages(user_id, id);
CREATE INDEX IF NOT EXISTS idx_messages_channel_status_id ON messages(channel_key, status, id);
CREATE INDEX IF NOT EXISTS idx_messages_channel_id ON messages(channel_key, id);
CREATE INDEX IF NOT EXISTS idx_messages_status_id ON messages(status, id);
CREATE INDEX IF NOT EXISTS idx_messages_submitted_at_id ON messages(submitted_at, id);
CREATE INDEX IF NOT EXISTS idx_messages_reviewed_at_id ON messages(reviewed_at, id);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  owner_reply TEXT,
  created_at INTEGER DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_feedback_status_id ON feedback(status, id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS sub_leaders (
  user_id INTEGER PRIMARY KEY,
  channel_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_by INTEGER,
  created_at INTEGER DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_sub_leaders_status_channel_user ON sub_leaders(status, channel_key, user_id);

CREATE TABLE IF NOT EXISTS anonymous_settings (
  user_id INTEGER PRIMARY KEY,
  receive_enabled INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER DEFAULT (unixepoch()),
  updated_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS anonymous_conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_a_id INTEGER NOT NULL,
  user_b_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  current_sender_id INTEGER,
  messages_in_turn INTEGER NOT NULL DEFAULT 0,
  turn_number INTEGER NOT NULL DEFAULT 1,
  deleted_by_a INTEGER NOT NULL DEFAULT 0,
  deleted_by_b INTEGER NOT NULL DEFAULT 0,
  last_message_at INTEGER,
  created_at INTEGER DEFAULT (unixepoch()),
  updated_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS anonymous_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  sender_id INTEGER NOT NULL,
  receiver_id INTEGER NOT NULL,
  message_text TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  channel_message_id INTEGER,
  reply_to_internal_id INTEGER,
  status TEXT NOT NULL DEFAULT 'sent',
  created_at INTEGER DEFAULT (unixepoch()),
  read_at INTEGER
);

CREATE TABLE IF NOT EXISTS anonymous_blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  blocker_id INTEGER NOT NULL,
  blocked_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS bot_announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  entities_json TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  eligible_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  fail_count INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER,
  created_at INTEGER DEFAULT (unixepoch()),
  activated_at INTEGER,
  cancelled_at INTEGER
);

CREATE TABLE IF NOT EXISTS bot_announcement_receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  announcement_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'delivered',
  created_at INTEGER DEFAULT (unixepoch())
);
