// /api/courses: list, add, follow, unfollow.
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { cleanCourseCode, isCourseCode, toId } = require('../utils/validate');
const { canonicalDepartment } = require('../utils/departments');

const router = express.Router();

// All courses ordered by code, each with followed=true/false for the current user.
router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT courses.id, courses.code, courses.title, courses.level, courses.department,
           CASE WHEN enrollments.id IS NULL THEN 0 ELSE 1 END AS followed_raw
    FROM courses
    LEFT JOIN enrollments
      ON enrollments.course_id = courses.id AND enrollments.user_id = ?
    ORDER BY courses.code
  `).all(req.user.id);

  res.json(rows.map((row) => ({
    id: row.id,
    code: row.code,
    title: row.title,
    level: row.level,
    department: row.department,
    followed: row.followed_raw === 1
  })));
});

// Add a course. Only rep/admin (checked on the server, not just hidden in the UI).
// Setting a department makes the course part of the catalog: students who
// register with that department and level follow it automatically.
router.post('/', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const code = cleanCourseCode(req.body.code);
  const title = String(req.body.title || '').trim();
  const level = String(req.body.level || '').trim();
  const departmentInput = String(req.body.department || '').trim();
  const department = departmentInput ? canonicalDepartment(departmentInput) : null;

  if (!isCourseCode(code)) {
    return res.status(400).json({ error: 'Course code must be 2 to 5 capital letters followed by 2 to 4 numbers, e.g. CSC201.' });
  }
  if (title.length < 2 || title.length > 150) {
    return res.status(400).json({ error: 'Course title must be 2 to 150 characters.' });
  }
  if (departmentInput && !department) {
    return res.status(400).json({ error: 'Choose a department from the official UNN list.' });
  }

  const existing = db.prepare('SELECT id FROM courses WHERE code = ?').get(code);
  if (existing) {
    return res.status(409).json({ error: 'This course code already exists.' });
  }

  const info = db.prepare('INSERT INTO courses (code, title, level, department) VALUES (?, ?, ?, ?)')
    .run(code, title, level || null, department || null);
  res.status(201).json({ id: info.lastInsertRowid, code, title, level: level || null, department: department || null });
});

// Follow a course (idempotent). Following twice does nothing, no error.
router.post('/:id/follow', requireAuth, (req, res) => {
  const id = toId(req.params.id);
  const course = id && db.prepare('SELECT id FROM courses WHERE id = ?').get(id);
  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }
  db.prepare('INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)').run(req.user.id, id);
  res.json({ message: 'You are now following this course.', followed: true });
});

// Unfollow a course (also fine if you were not following it).
router.delete('/:id/follow', requireAuth, (req, res) => {
  const id = toId(req.params.id);
  const course = id && db.prepare('SELECT id FROM courses WHERE id = ?').get(id);
  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }
  db.prepare('DELETE FROM enrollments WHERE user_id = ? AND course_id = ?').run(req.user.id, id);
  res.json({ message: 'You have unfollowed this course.', followed: false });
});

module.exports = router;
