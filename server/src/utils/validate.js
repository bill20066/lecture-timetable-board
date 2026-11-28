// Small validation helpers shared by the route files.

// Monday to Sunday, always in this order.
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Academic levels (Nigerian university year groups).
const LEVELS = ['100', '200', '300', '400', '500'];

// Genders tracked for the admin panel records.
const GENDERS = ['male', 'female'];

// Kinds of academic events a rep can post.
const EVENT_TYPES = ['test', 'assignment', 'exam', 'other'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/; // 24-hour HH:MM
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;             // YYYY-MM-DD
const COURSE_CODE_RE = /^[A-Z]{2,5}[0-9]{2,4}$/;   // e.g. CSC201

function isEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value);
}

function isTime(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

// A real calendar date like 2026-12-03 (rejects 2026-02-31).
function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isDay(value) {
  return DAYS.includes(value);
}

function isLevel(value) {
  return LEVELS.includes(value);
}

function isGender(value) {
  return GENDERS.includes(value);
}

function isEventType(value) {
  return EVENT_TYPES.includes(value);
}

// "csc 201" -> "CSC201" (spec: uppercased, spaces removed).
function cleanCourseCode(raw) {
  return String(raw || '').replace(/\s+/g, '').toUpperCase();
}

function isCourseCode(code) {
  return COURSE_CODE_RE.test(code);
}

// Positive integer id from a URL param or body field, or null if invalid.
function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

module.exports = {
  DAYS,
  LEVELS,
  GENDERS,
  EVENT_TYPES,
  EMAIL_RE,
  TIME_RE,
  DATE_RE,
  COURSE_CODE_RE,
  isEmail,
  isTime,
  isValidDate,
  isDay,
  isLevel,
  isGender,
  isEventType,
  cleanCourseCode,
  isCourseCode,
  toId
};
