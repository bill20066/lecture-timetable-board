// Small validation helpers shared by the route files.

// Monday to Sunday, always in this order.
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/; // 24-hour HH:MM
const COURSE_CODE_RE = /^[A-Z]{2,5}[0-9]{2,4}$/;   // e.g. CSC201

function isEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value);
}

function isTime(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

function isDay(value) {
  return DAYS.includes(value);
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
  EMAIL_RE,
  TIME_RE,
  COURSE_CODE_RE,
  isEmail,
  isTime,
  isDay,
  cleanCourseCode,
  isCourseCode,
  toId
};
