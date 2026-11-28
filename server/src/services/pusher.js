// Web push notifications (v2 extension): lecture alerts pop up on the
// student's phone lock screen, as prominent as a normal message.
// Uses the VAPID keys from environment variables. Like email, a failed
// push is only logged - it must never fail the rep's request.
const webpush = require('web-push');
const db = require('../config/db');

let configured = false;

function isPushEnabled() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function init() {
  if (!isPushEnabled()) return false;
  if (!configured) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:you@example.com',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
    configured = true;
  }
  return true;
}

// Send to one saved subscription. Removes subscriptions the phone has
// abandoned (404/410) so dead rows do not pile up.
async function sendToSubscription(row, payload) {
  try {
    await webpush.sendNotification(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      JSON.stringify(payload)
    );
    return 'sent';
  } catch (err) {
    if (err.statusCode === 404 || err.statusCode === 410) {
      db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(row.id);
      return 'expired-removed';
    }
    console.error('Push failed for one device: ' + (err.message || err));
    return 'failed';
  }
}

// Push an alert to every follower who enabled notifications.
// Called in the background (never awaited inside a request).
async function pushFollowers(followers, payload) {
  if (!init()) {
    console.log('[PUSH DISABLED] Would notify ' + followers.length + ' student(s): ' + payload.title);
    return;
  }
  if (followers.length === 0) return;

  const userIds = followers.map((u) => u.id);
  const placeholders = userIds.map(() => '?').join(',');
  const subscriptions = db.prepare(
    'SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id IN (' + placeholders + ')'
  ).all(...userIds);

  const results = await Promise.all(subscriptions.map((row) => sendToSubscription(row, payload)));
  const sent = results.filter((r) => r === 'sent').length;
  console.log('Push "' + payload.title + '" sent to ' + sent + '/' + subscriptions.length + ' device(s)');
}

module.exports = { isPushEnabled, pushFollowers };
