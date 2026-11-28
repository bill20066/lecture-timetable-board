// /api/events: academic events (tests, assignment/project submissions, exams).
// v2 extension: reps can post more than timetable changes; followers are
// emailed and pushed when an event is created.
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { notifyEvent } = require('../services/notify');
const { toId, isEventType, isValidDate, isTime } = require('../utils/validate');

const router = express.Router();

const EVENT_SELECT = `
  SELECT e.id, e.course_id, c.code AS course_code, c.title AS course_title,
         e.title, e.description, e.event_type, e.event_date, e.event_time,
         u.full_name AS posted_by, e.created_at
  FROM events e
  JOIN courses c ON c.id = e.course_id
  LEFT JOIN users u ON u.id = e.created_by
`;

// List events, soonest first. ?course=<id or code>, ?mine=true (followed only).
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

  let sql = EVENT_SELECT;
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  sql += ' ORDER BY e.event_date ASC, e.event_time ASC, e.id ASC';

  res.json(db.prepare(sql).all(...params));
});

// Post an academic event -> followers are emailed and pushed.
router.post('/', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const course_id = toId(req.body.course_id);
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const event_type = String(req.body.event_type || 'other');
  const event_date = String(req.body.event_date || '').trim();
  const event_time = String(req.body.event_time || '').trim();

  const course = course_id && db.prepare('SELECT id, code FROM courses WHERE id = ?').get(course_id);
  if (!course) return res.status(404).json({ error: 'Course not found.' });
  if (!isEventType(event_type)) {
    return res.status(400).json({ error: 'Event type must be test, assignment, exam or other.' });
  }
  if (title.length < 3 || title.length > 120) {
    return res.status(400).json({ error: 'Title must be 3 to 120 characters.' });
  }
  if (description.length > 2000) {
    return res.status(400).json({ error: 'Description must be at most 2000 characters.' });
  }
  if (!isValidDate(event_date)) {
    return res.status(400).json({ error: 'Date must be a real date in YYYY-MM-DD format.' });
  }
  if (event_time && !isTime(event_time)) {
    return res.status(400).json({ error: 'Time must be in 24-hour HH:MM format.' });
  }

  const info = db.prepare(`
    INSERT INTO events (course_id, title, description, event_type, event_date, event_time, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(course.id, title, description || null, event_type, event_date, event_time || null, req.user.id);

  const event = db.prepare(EVENT_SELECT + ' WHERE e.id = ?').get(info.lastInsertRowid);

  // Notify in the background (email + push); failures are logged only.
  notifyEvent(course, event);

  res.status(201).json(event);
});

// Delete an event. No notification is sent for a deletion.
router.delete('/:id', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const id = toId(req.params.id);
  const existing = id && db.prepare('SELECT id FROM events WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Event not found.' });

  db.prepare('DELETE FROM events WHERE id = ?').run(id);
  res.json({ message: 'Event deleted.' });
});

module.exports = router;
