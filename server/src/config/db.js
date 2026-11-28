// Opens the SQLite database and creates every table on startup.
// One file on disk, no database server to install.
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbFile = process.env.DB_FILE || './data/timetable.db';
const fullPath = path.resolve(process.cwd(), dbFile);

// Make sure the folder for the database file exists.
fs.mkdirSync(path.dirname(fullPath), { recursive: true });

const db = new Database(fullPath);

// SQLite has foreign key checks OFF by default; turn them ON.
db.pragma('foreign_keys = ON');

// All tables from the spec plus the v2 extension tables.
// CREATE IF NOT EXISTS means existing data is kept.
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','rep','admin')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  venue TEXT NOT NULL,
  lecturer TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  timetable_entry_id INTEGER REFERENCES timetable_entries(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'general' CHECK (type IN ('general','change')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- v2: assistant rep invite codes minted by reps in the dashboard.
CREATE TABLE IF NOT EXISTS rep_invite_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  label TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- v2: academic events (tests, assignment/project deadlines, exams).
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL DEFAULT 'other' CHECK (event_type IN ('test','assignment','exam','other')),
  event_date TEXT NOT NULL,
  event_time TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- v2: web push subscriptions (one row per browser/device).
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
`);

// Small migration for databases created before v2: add the profile columns
// to users (department, level, gender) if they are missing.
// CREATE TABLE IF NOT EXISTS cannot add columns to an existing table.
const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
for (const [column, definition] of [
  ['department', 'TEXT'],
  ['level', 'TEXT'],
  ['gender', 'TEXT']
]) {
  if (!userColumns.includes(column)) {
    db.exec('ALTER TABLE users ADD COLUMN ' + column + ' ' + definition);
  }
}

// v2.1: courses know their department, so a new student can be enrolled
// automatically in every course of their department and level.
const courseColumns = db.prepare('PRAGMA table_info(courses)').all().map((c) => c.name);
if (!courseColumns.includes('department')) {
  db.exec("ALTER TABLE courses ADD COLUMN department TEXT");
}

module.exports = db;
