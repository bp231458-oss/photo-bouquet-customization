import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
}

export const DB_PATH = path.join(DATA_DIR, 'forever_in_bloom.sqlite');
export const OWNER_PHOTO_DIR = DATA_DIR;

export function getDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

export function initDatabase(): DatabaseSync {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      marketing_consent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      returning_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

    CREATE TABLE IF NOT EXISTS design_sessions (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'registered',
      last_step TEXT NOT NULL DEFAULT 'registered',
      uploaded_photos_count INTEGER NOT NULL DEFAULT 0,
      has_wrapping INTEGER NOT NULL DEFAULT 0,
      has_flowers INTEGER NOT NULL DEFAULT 0,
      has_stickers INTEGER NOT NULL DEFAULT 0,
      has_customized INTEGER NOT NULL DEFAULT 0,
      estimated_price REAL,
      base_price REAL,
      design_snapshot_json TEXT,
      order_clicked INTEGER NOT NULL DEFAULT 0,
      order_enquiry_sent INTEGER NOT NULL DEFAULT 0,
      order_status TEXT NOT NULL DEFAULT 'none',
      confirmed_order_value REAL,
      owner_notes TEXT NOT NULL DEFAULT '',
      registered_at TEXT NOT NULL,
      started_at TEXT,
      completed_at TEXT,
      last_activity_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_customer ON design_sessions(customer_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_status ON design_sessions(status);
    CREATE INDEX IF NOT EXISTS idx_sessions_order_status ON design_sessions(order_status);

    CREATE TABLE IF NOT EXISTS session_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL REFERENCES design_sessions(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      step TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_events_session ON session_events(session_id);
    CREATE INDEX IF NOT EXISTS idx_events_type ON session_events(event_type);

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES design_sessions(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      design_ref TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 10),
      feedback TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
    CREATE INDEX IF NOT EXISTS idx_reviews_session ON reviews(session_id);

    CREATE TABLE IF NOT EXISTS deletion_requests (
      id TEXT PRIMARY KEY,
      customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      contact_note TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  return db;
}

export function getSetting<T>(db: DatabaseSync, key: string): T | null {
  const row = db
    .prepare('SELECT value_json FROM app_settings WHERE key = ?')
    .get(key) as { value_json?: string } | undefined;
  if (!row?.value_json) return null;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return null;
  }
}

export function setSetting(db: DatabaseSync, key: string, value: unknown): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO app_settings (key, value_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run(key, JSON.stringify(value), now);
}

export function deleteSetting(db: DatabaseSync, key: string): void {
  db.prepare('DELETE FROM app_settings WHERE key = ?').run(key);
}
