// Saves the alert announcement and emails the followers of a course.
// Email sending happens in the BACKGROUND: routes never await it, and any
// email error is only logged. A failed email must never fail a request.
const db = require('../config/db');
const { isEmailEnabled, sendMail } = require('./mailer');

const BATCH_SIZE = 50; // BCC at most 50 addresses per email (spec rule).

// The first address in CLIENT_URL is the "log in here" link inside emails.
function firstClientUrl() {
  return (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
}

// Email subject: "[COURSECODE] Title".
function subjectFor(course, title) {
  return '[' + course.code + '] ' + title;
}

// Body: message, blank line, login link, signature.
function bodyFor(message) {
  return (
    message +
    '\n\nLog in to see the full timetable and announcements: ' + firstClientUrl() +
    '\n- Lecture Timetable Board'
  );
}

async function emailFollowers(course, title, message, followers) {
  const subject = subjectFor(course, title);
  const text = bodyFor(message);

  if (!isEmailEnabled()) {
    console.log('[EMAIL DISABLED] Would email ' + followers.length + ' student(s): ' + subject);
    return;
  }

  const sender = process.env.EMAIL_FROM || process.env.EMAIL_USER;
  for (let i = 0; i < followers.length; i += BATCH_SIZE) {
    const batch = followers.slice(i, i + BATCH_SIZE);
    try {
      await sendMail({
        to: sender,
        bcc: batch.map((u) => u.email),
        subject,
        text
      });
      console.log('Email sent to ' + batch.length + ' student(s): ' + subject);
    } catch (err) {
      // Logged only. The rep's request already finished successfully.
      console.error('Email batch failed (' + batch.length + ' recipient(s)): ' + err.message);
    }
  }
}

// Saves the announcement, finds followers, then emails them without waiting.
// Returns the saved announcement row so the route can answer the request at once.
function notifyCourse(course, { title, message, type = 'general', timetableEntryId = null, createdBy = null }) {
  // 1. Save the announcement.
  const info = db.prepare(
    'INSERT INTO announcements (course_id, timetable_entry_id, title, message, type, created_by) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(course.id, timetableEntryId, title, message, type, createdBy);

  const announcement = db.prepare(
    'SELECT a.*, c.code AS course_code FROM announcements a JOIN courses c ON c.id = a.course_id WHERE a.id = ?'
  ).get(info.lastInsertRowid);

  // 2. Find the followers (enrollments joined with users).
  const followers = db.prepare(
    'SELECT users.id, users.email FROM enrollments JOIN users ON users.id = enrollments.user_id WHERE enrollments.course_id = ?'
  ).all(course.id);

  // 3. Email in the background. No await here, and a catch as a final safety net.
  emailFollowers(course, title, message, followers).catch((err) => {
    console.error('Email sending failed: ' + err.message);
  });

  return announcement;
}

module.exports = { notifyCourse };
