// Service worker khusus notifikasi (About #145). Chrome Android menolak `new Notification()`;
// notifikasi di sana hanya bisa lewat registration.showNotification. Sengaja TANPA handler
// `fetch`: tidak ada cache dan tidak ada permintaan jaringan yang dicegat.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.importScripts('/notification-click.js');
