// /api/auth: register, login and me.
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { isEmail } = require('../utils/validate');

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
  return { id: row.id, full_name: row.full_name, email: row.email, role: row.role };
}

// Create an account. Role is 'student' unless a correct rep_code is supplied, then 'rep'.
router.post('/register', (req, res) => {
  const full_name = String(req.body.full_name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const rep_code = String(req.body.rep_code || '').trim();

  if (full_name.length < 2 || full_name.length > 100) {
    return res.status(400).json({ error: 'Full name must be 2 to 100 characters.' });
  }
  if (!isEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  let role = 'student';
  if (rep_code) {
    if (rep_code !== (process.env.REP_INVITE_CODE || '')) {
      return res.status(400).json({ error: 'The course rep code is not correct.' });
    }
    role = 'rep';
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const password_hash = bcrypt.hashSync(password, 10); // cost 10
  const info = db.prepare(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(full_name, email, password_hash, role);

  const user = { id: info.lastInsertRowid, full_name, email, role };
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
  const row = db.prepare('SELECT id, full_name, email, role FROM users WHERE id = ?').get(req.user.id);
  if (!row) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({ user: publicUser(row) });
});

module.exports = router;
