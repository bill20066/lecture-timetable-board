// Service worker: receives push messages and shows the notification,
// even when the site is closed. Tapping it opens the timetable.
self.addEventListener('push', (event) => {
  let data = {
    title: 'Lecture alert',
    body: 'A lecture change was posted. Open the board to see it.',
    url: '/'
  };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (err) {
    // Plain-text payload: show it as the body.
    if (event.data) data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/notification-icon.png',
      badge: '/notification-badge.png',
      // Android: keep it at the top of the notification shade,
      // with sound/vibration where the phone allows it.
      tag: 'lecture-alert',
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: data.url }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus the app if it is already open, otherwise open it.
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
