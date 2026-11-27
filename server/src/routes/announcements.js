// /api/announcements: list, post, delete.
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { notifyCourse } = require('../services/notify');
const { toId } = require('../utils/validate');

const router = express.Router();

// Newest first, at most 100. ?course=<id or code>, ?mine=true (followed courses only).
router.get('/', requireAuth, (req, res) => {
  const conditions = [];
  const params = [];

  const courseParam = req.query.course;
  if (courseParam) {
    const asId = toId(courseParam);
    if (asId) {
      conditions.push('a.course_id = ?');
      params.push(asId);
    } else {
      conditions.push('c.code = ?');
      params.push(String(courseParam).trim().toUpperCase());
    }
  }
  if (req.query.mine === 'true') {
    conditions.push('a.course_id IN (SELECT course_id FROM enrollments WHERE user_id = ?)');
    params.push(req.user.id);
  }

  let sql = `
    SELECT a.id, a.course_id, c.code AS course_code, a.title, a.message, a.type,
           a.created_at, u.full_name AS posted_by
    FROM announcements a
    JOIN courses c ON c.id = a.course_id
    LEFT JOIN users u ON u.id = a.created_by
  `;
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  sql += ' ORDER BY a.created_at DESC, a.id DESC LIMIT 100';

  res.json(db.prepare(sql).all(...params));
});

// Post a general announcement -> saved and emailed to followers.
router.post('/', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const course_id = toId(req.body.course_id);
  const title = String(req.body.title || '').trim();
  const message = String(req.body.message || '').trim();

  const course = course_id && db.prepare('SELECT id, code FROM courses WHERE id = ?').get(course_id);
  if (!course) return res.status(404).json({ error: 'Course not found.' });
  if (title.length < 3 || title.length > 120) {
    return res.status(400).json({ error: 'Title must be 3 to 120 characters.' });
  }
  if (message.length < 3 || message.length > 2000) {
    return res.status(400).json({ error: 'Message must be 3 to 2000 characters.' });
  }

  const announcement = notifyCourse(course, {
    title,
    message,
    type: 'general',
    createdBy: req.user.id
  });
  res.status(201).json(announcement);
});

// Delete an announcement. No email is sent for a deletion.
router.delete('/:id', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const id = toId(req.params.id);
  const existing = id && db.prepare('SELECT id FROM announcements WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Announcement not found.' });

  db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  res.json({ message: 'Announcement deleted.' });
});

module.exports = router;
