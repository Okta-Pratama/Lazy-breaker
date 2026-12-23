// Ketukan notifikasi: buka/fokuskan aplikasi lalu teruskan datanya. Dipakai `sw.js` (build web)
// dan `notification-sw.js` (cadangan saat `sw.js` tidak ada).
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
