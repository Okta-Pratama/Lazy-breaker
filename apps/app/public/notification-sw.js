// Service worker khusus notifikasi (About #145). Chrome Android menolak `new Notification()`;
// notifikasi di sana hanya bisa lewat registration.showNotification. Sengaja TANPA handler
// `fetch`: tidak ada cache dan tidak ada permintaan jaringan yang dicegat.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const payload = { type: 'lb-notification-tap', ...(event.notification.data ?? {}) };
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const target = windows[0] ?? (await self.clients.openWindow('/'));
      if (!target) return;
      if ('focus' in target) await target.focus();
      target.postMessage(payload);
    }),
  );
});
