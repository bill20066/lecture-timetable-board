// /api/push: web push notification endpoints (v2 extension).
// The browser stores a subscription per device; the server stores it so
// future alerts can be pushed to that phone.
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// The VAPID public key is public by design; the browser needs it to subscribe.
router.get('/public-key', requireAuth, (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY || null });
});

// Save/refresh this device's subscription for the logged-in user.
router.post('/subscribe', requireAuth, (req, res) => {
  const endpoint = String((req.body && req.body.endpoint) || '').trim();
  const keys = (req.body && req.body.keys) || {};
  const p256dh = String(keys.p256dh || '').trim();
  const auth = String(keys.auth || '').trim();

  if (!endpoint.startsWith('https://') || !p256dh || !auth) {
    return res.status(400).json({ error: 'Invalid push subscription.' });
  }

  // One row per endpoint (device); re-subscribing refreshes it.
  db.prepare(`
    INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET
      user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth
  `).run(req.user.id, endpoint, p256dh, auth);

  res.json({ message: 'You will now receive lecture alerts on this device.', enabled: true });
});

// Remove this device's subscription (user turned alerts off).
router.post('/unsubscribe', requireAuth, (req, res) => {
  const endpoint = String((req.body && req.body.endpoint) || '').trim();
  if (!endpoint) {
    return res.status(400).json({ error: 'Missing subscription endpoint.' });
  }
  db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?').run(endpoint, req.user.id);
  res.json({ message: 'Lecture alerts are turned off for this device.', enabled: false });
});

module.exports = router;
