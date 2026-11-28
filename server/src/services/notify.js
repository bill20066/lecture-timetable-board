// Notifies the followers of a course about a change or an event.
// Email and push both happen in the BACKGROUND: routes never await them,
// and any failure is only logged. A failed notification must never fail a request.
const db = require('../config/db');
const { isEmailEnabled, sendMail } = require('./mailer');
const { pushFollowers } = require('./pusher');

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

// Followers of a course (enrollments joined with users).
function getFollowers(courseId) {
  return db.prepare(
    'SELECT users.id, users.email FROM enrollments JOIN users ON users.id = enrollments.user_id WHERE enrollments.course_id = ?'
  ).all(courseId);
}

// Send email (in batches) and push (one per device) in the background.
function dispatch(course, subject, text, pushBody, followers) {
  emailFollowers(course, subject, text, followers).catch((err) => {
    console.error('Email sending failed: ' + err.message);
  });
  pushFollowers(followers, {
    title: subject,
    body: pushBody,
    url: '/'
  }).catch((err) => {
    console.error('Push sending failed: ' + err.message);
  });
}

async function emailFollowers(course, subject, text, followers) {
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

// Used by timetable add/edit/delete and general announcements:
// saves the announcement, then notifies the followers.
// Returns the saved announcement row so the route can answer at once.
function notifyCourse(course, { title, message, type = 'general', timetableEntryId = null, createdBy = null }) {
  // 1. Save the announcement.
  const info = db.prepare(
    'INSERT INTO announcements (course_id, timetable_entry_id, title, message, type, created_by) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(course.id, timetableEntryId, title, message, type, createdBy);

  const announcement = db.prepare(
    'SELECT a.*, c.code AS course_code FROM announcements a JOIN courses c ON c.id = a.course_id WHERE a.id = ?'
  ).get(info.lastInsertRowid);

  // 2. Find the followers, 3. notify them in the background.
  const followers = getFollowers(course.id);
  const subject = subjectFor(course, title);
  const firstLine = String(message || '').split('\n')[0];
  dispatch(course, subject, bodyFor(message), course.code + ': ' + firstLine, followers);

  return announcement;
}

// v2: academic events (tests, assignments, exams). Saved in the events
// table, then emailed + pushed to followers. No announcements row is created.
function notifyEvent(course, event) {
  const labels = { test: 'Test', assignment: 'Assignment / Project submission', exam: 'Exam', other: 'Academic event' };
  const whenLine = 'Date: ' + event.event_date + (event.event_time ? ' at ' + event.event_time + ' (24-hour time)' : '');
  const message =
    labels[event.event_type] + ': ' + event.title + '\n' +
    'Course: ' + course.code + '\n' +
    whenLine +
    (event.description ? '\n\n' + event.description : '');

  const followers = getFollowers(course.id);
  const subject = subjectFor(course, event.title);
  dispatch(course, subject, bodyFor(message), course.code + ': ' + labels[event.event_type] + ' on ' + event.event_date, followers);
  return message;
}

module.exports = { notifyCourse, notifyEvent };
