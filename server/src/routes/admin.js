// /api/admin/records: the personal admin panel data (v2 extension).
// Admins can see who registered and their department, level and gender,
// plus simple totals. Read-only; students and reps get 403.
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Never returns password_hash.
router.get('/records', requireAuth, requireRole('admin'), (req, res) => {
  const users = db.prepare(`
    SELECT id, full_name, email, role, department, level, gender, created_at
    FROM users
    ORDER BY created_at DESC, id DESC
  `).all();

  const groupBy = (column) => db.prepare(
    'SELECT ' + column + ' AS name, COUNT(*) AS n FROM users GROUP BY ' + column + ' ORDER BY n DESC'
  ).all();

  res.json({
    total: users.length,
    users,
    counts: {
      by_role: groupBy('role'),
      by_department: groupBy('department'),
      by_level: groupBy('level'),
      by_gender: groupBy('gender')
    }
  });
});

module.exports = router;
