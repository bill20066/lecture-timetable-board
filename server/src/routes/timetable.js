// /api/timetable: list, create, edit, delete entries.
// Every create/edit/delete also saves a 'change' announcement and emails followers.
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { notifyCourse } = require('../services/notify');
const { DAYS, isDay, isTime, toId } = require('../utils/validate');

const router = express.Router();

// Sort Monday to Sunday, then start_time (spec order).
const DAY_ORDER = Object.fromEntries(DAYS.map((day, index) => [day, index]));

const ENTRY_SELECT = `
  SELECT e.id, e.course_id, c.code AS course_code, c.title AS course_title,
         e.day_of_week, e.start_time, e.end_time, e.venue, e.lecturer, e.updated_at
  FROM timetable_entries e
  JOIN courses c ON c.id = e.course_id
`;

function getEntryById(id) {
  return db.prepare(ENTRY_SELECT + ' WHERE e.id = ?').get(id);
}

// Read and validate the fields a rep sends for create/edit.
// Returns {course, fields} or {error: {status, message}}.
function readEntryFields(body) {
  const course_id = toId(body.course_id);
  const day_of_week = body.day_of_week;
  const start_time = String(body.start_time || '').trim();
  const end_time = String(body.end_time || '').trim();
  const venue = String(body.venue || '').trim();
  const lecturer = String(body.lecturer || '').trim();

  const course = course_id && db.prepare('SELECT id, code FROM courses WHERE id = ?').get(course_id);
  if (!course) return { error: { status: 404, message: 'Course not found.' } };
  if (!isDay(day_of_week)) return { error: { status: 400, message: 'Choose a day from Monday to Sunday.' } };
  if (!isTime(start_time) || !isTime(end_time)) {
    return { error: { status: 400, message: 'Times must be in 24-hour HH:MM format.' } };
  }
  if (end_time <= start_time) {
    return { error: { status: 400, message: 'End time must be after start time.' } };
  }
  if (venue.length < 2 || venue.length > 100) {
    return { error: { status: 400, message: 'Venue must be 2 to 100 characters.' } };
  }
  if (lecturer.length > 100) {
    return { error: { status: 400, message: 'Lecturer name must be at most 100 characters.' } };
  }

  return {
    course,
    fields: { course_id, day_of_week, start_time, end_time, venue, lecturer: lecturer || null }
  };
}

// One plain line describing a class slot, used in Before/Now messages.
function describeSlot(slot) {
  let text = slot.day_of_week + ' ' + slot.start_time + '-' + slot.end_time + ' at ' + slot.venue;
  if (slot.lecturer) text += ', Lecturer: ' + slot.lecturer;
  return text;
}

// List entries. ?course=<id or code> filters one course; ?mine=true only followed courses.
router.get('/', requireAuth, (req, res) => {
  const conditions = [];
  const params = [];

  const courseParam = req.query.course;
  if (courseParam) {
    const asId = toId(courseParam);
    if (asId) {
      conditions.push('e.course_id = ?');
      params.push(asId);
    } else {
      conditions.push('c.code = ?');
      params.push(String(courseParam).trim().toUpperCase());
    }
  }
  if (req.query.mine === 'true') {
    conditions.push('e.course_id IN (SELECT course_id FROM enrollments WHERE user_id = ?)');
    params.push(req.user.id);
  }

  let sql = ENTRY_SELECT;
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');

  const rows = db.prepare(sql).all(...params);
  rows.sort((a, b) =>
    DAY_ORDER[a.day_of_week] - DAY_ORDER[b.day_of_week] ||
    a.start_time.localeCompare(b.start_time)
  );
  res.json(rows);
});

// Create an entry -> announcement 'New class added' + email to followers.
router.post('/', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const parsed = readEntryFields(req.body);
  if (parsed.error) return res.status(parsed.error.status).json({ error: parsed.error.message });
  const { course, fields } = parsed;

  const info = db.prepare(`
    INSERT INTO timetable_entries (course_id, day_of_week, start_time, end_time, venue, lecturer, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(fields.course_id, fields.day_of_week, fields.start_time, fields.end_time, fields.venue, fields.lecturer, req.user.id);

  notifyCourse(course, {
    title: 'New class added',
    message: 'A new class has been added to ' + course.code + '.\n\n' + describeSlot(fields),
    type: 'change',
    timetableEntryId: info.lastInsertRowid,
    createdBy: req.user.id
  });

  res.status(201).json(getEntryById(info.lastInsertRowid));
});

// Edit an entry -> announcement 'Timetable change' with Before/Now lines + email.
// Last save wins if two reps edit at once (stated in README limitations).
router.put('/:id', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const id = toId(req.params.id);
  const existing = id && db.prepare('SELECT * FROM timetable_entries WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Timetable entry not found.' });

  const parsed = readEntryFields(req.body);
  if (parsed.error) return res.status(parsed.error.status).json({ error: parsed.error.message });
  const { course, fields } = parsed;

  db.prepare(`
    UPDATE timetable_entries
    SET course_id = ?, day_of_week = ?, start_time = ?, end_time = ?, venue = ?, lecturer = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
    WHERE id = ?
  `).run(fields.course_id, fields.day_of_week, fields.start_time, fields.end_time, fields.venue, fields.lecturer, id);

  notifyCourse(course, {
    title: 'Timetable change',
    message:
      'The timetable for ' + course.code + ' has changed.\n\n' +
      'Before: ' + describeSlot(existing) + '\n' +
      'Now: ' + describeSlot(fields),
    type: 'change',
    timetableEntryId: id,
    createdBy: req.user.id
  });

  res.json(getEntryById(id));
});

// Delete an entry -> announcement 'Class removed' (timetable_entry_id null) + email.
// Deleting the entry keeps its announcements.
router.delete('/:id', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const id = toId(req.params.id);
  const existing = id && db.prepare('SELECT * FROM timetable_entries WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Timetable entry not found.' });

  const course = db.prepare('SELECT id, code FROM courses WHERE id = ?').get(existing.course_id);
  db.prepare('DELETE FROM timetable_entries WHERE id = ?').run(id);

  notifyCourse(course, {
    title: 'Class removed',
    message: 'A class has been removed from ' + course.code + '.\n\n' + describeSlot(existing),
    type: 'change',
    timetableEntryId: null,
    createdBy: req.user.id
  });

  res.json({ message: 'Timetable entry deleted.' });
});

module.exports = router;
