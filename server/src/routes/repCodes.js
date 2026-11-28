// /api/rep-codes: class reps mint their own invite codes (v2 extension).
// A rep creates a code, shares it with the assistant class rep, and whoever
// registers with it becomes a rep too. Codes can be revoked at any time.
const express = require('express');
const crypto = require('crypto');
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { toId } = require('../utils/validate');

const router = express.Router();

// 6 unambiguous characters (no I/1/O/0) after the REP- prefix.
function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'REP-';
  for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(chars.length)];
  return code;
}

// List the codes I created as a rep.
router.get('/', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const rows = db.prepare(`
    SELECT id, code, label, created_at FROM rep_invite_codes
    WHERE created_by = ? ORDER BY created_at DESC, id DESC
  `).all(req.user.id);
  res.json(rows);
});

// Create a new assistant rep code.
router.post('/', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const label = String((req.body && req.body.label) || '').trim();
  if (label.length > 50) {
    return res.status(400).json({ error: 'Label must be at most 50 characters.' });
  }

  // Retry on the (very unlikely) chance of a duplicate code.
  let info;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      info = db.prepare(
        'INSERT INTO rep_invite_codes (code, label, created_by) VALUES (?, ?, ?)'
      ).run(generateCode(), label || null, req.user.id);
      break;
    } catch (err) {
      if (!String(err.message).includes('UNIQUE')) throw err;
    }
  }

  const row = db.prepare('SELECT id, code, label, created_at FROM rep_invite_codes WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

// Revoke a code. Reps can delete only their own; admins can delete any.
router.delete('/:id', requireAuth, requireRole('rep', 'admin'), (req, res) => {
  const id = toId(req.params.id);
  const row = id && db.prepare('SELECT id, created_by FROM rep_invite_codes WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Code not found.' });
  if (row.created_by !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only delete codes you created.' });
  }
  db.prepare('DELETE FROM rep_invite_codes WHERE id = ?').run(id);
  res.json({ message: 'Code deleted. Anyone who has not used it can no longer register as a rep with it.' });
});

module.exports = router;
