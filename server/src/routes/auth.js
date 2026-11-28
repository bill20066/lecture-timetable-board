// /api/auth: register, login and me.
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { isEmail, isLevel, isGender } = require('../utils/validate');
const { canonicalDepartment } = require('../utils/departments');

const router = express.Router();

// JWT payload {id, role, email}, signed with JWT_SECRET, expiry from JWT_EXPIRES_IN.
function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Never return password_hash to a client.
function publicUser(row) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    department: row.department,
    level: row.level,
    gender: row.gender
  };
}

// Work out the role from the code a new user typed.
// Admin code (env) -> admin. Environment rep code or a rep-minted
// assistant code -> rep. Anything else is rejected.
function roleForCode(rep_code) {
  const adminCode = process.env.ADMIN_INVITE_CODE || '';
  const envRepCode = process.env.REP_INVITE_CODE || '';

  if (adminCode && rep_code === adminCode) return 'admin';
  if (envRepCode && rep_code === envRepCode) return 'rep';

  const assistantCode = db.prepare('SELECT id FROM rep_invite_codes WHERE code = ?').get(rep_code);
  if (assistantCode) return 'rep';

  return null; // wrong code
}

// Create an account. Role is 'student' unless a correct code is supplied.
router.post('/register', (req, res) => {
  const full_name = String(req.body.full_name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const rep_code = String(req.body.rep_code || '').trim();
  const department = canonicalDepartment(req.body.department);
  const level = String(req.body.level || '').trim();
  const gender = String(req.body.gender || '').trim().toLowerCase();

  if (full_name.length < 2 || full_name.length > 100) {
    return res.status(400).json({ error: 'Full name must be 2 to 100 characters.' });
  }
  if (!isEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (!department) {
    return res.status(400).json({ error: 'Choose your department from the list.' });
  }
  if (!isLevel(level)) {
    return res.status(400).json({ error: 'Level must be 100, 200, 300, 400 or 500.' });
  }
  if (!isGender(gender)) {
    return res.status(400).json({ error: 'Gender must be male or female.' });
  }

  let role = 'student';
  if (rep_code) {
    role = roleForCode(rep_code);
    if (!role) {
      return res.status(400).json({ error: 'The course rep code is not correct.' });
    }
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const password_hash = bcrypt.hashSync(password, 10); // cost 10
  const info = db.prepare(`
    INSERT INTO users (full_name, email, password_hash, role, department, level, gender)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(full_name, email, password_hash, role, department, level, gender);

  const user = { id: info.lastInsertRowid, full_name, email, role, department, level, gender };

  // Catalog auto-enrollment: a new student immediately follows every course
  // of their own department and level (if the department has catalog courses).
  // Following is idempotent and the student can unfollow anything later.
  if (department && level) {
    db.prepare(`
      INSERT OR IGNORE INTO enrollments (user_id, course_id)
      SELECT ?, id FROM courses WHERE department = ? AND level = ?
    `).run(user.id, department, level);
  }

  res.status(201).json({ token: signToken(user), user });
});

// Log in. Same message for unknown email and wrong password (never reveal which).
router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password.' });
  }
  res.json({ token: signToken(row), user: publicUser(row) });
});

// Return the current user from the database (the role may have changed since login).
router.get('/me', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, full_name, email, role, department, level, gender FROM users WHERE id = ?').get(req.user.id);
  if (!row) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({ user: publicUser(row) });
});

module.exports = router;
