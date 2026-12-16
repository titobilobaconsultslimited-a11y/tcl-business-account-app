self.addEventListener('push', event => {
  let payload = {};
  try {
    if (event.data) payload = event.data.json();
  } catch (error) {
    console.error('Unable to parse push notification payload:', error);
  }

  event.waitUntil(self.registration.showNotification(payload.title || 'TCL Portal', {
    body: payload.body || 'You have a new business update.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: payload.url || '/' },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin);
  if (target.origin !== self.location.origin) target.href = self.location.origin;

  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) {
      existing.navigate(target.href);
      return existing.focus();
    }
    return clients.openWindow(target.href);
  }));
});
