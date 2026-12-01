import type { NotificationsPort } from '../../ports';

// Batas setTimeout di browser (~24,8 hari). Yang lebih jauh dijadwalkan ulang saat app dibuka.
const MAX_DELAY_MS = 2_147_483_647;

/** Notification API + setTimeout: hanya berbunyi selama tab terbuka (01 §3). */
export function createWebNotifications(now: () => number = () => Date.now()): NotificationsPort {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const cancelAll = () => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    return Promise.resolve();
  };

  return {
    async requestPermission() {
      if (typeof Notification === 'undefined') return 'denied';
      const result = await Notification.requestPermission();
      return result === 'default' ? 'prompt' : result;
    },
    async replacePlan(items) {
      await cancelAll();
      if (typeof Notification === 'undefined') return;
      for (const item of items) {
        const delay = Date.parse(item.at) - now();
        if (Number.isNaN(delay) || delay < 0 || delay > MAX_DELAY_MS) continue;
        timers.set(
          item.id,
          setTimeout(() => {
            if (Notification.permission === 'granted') {
              new Notification(item.title, { body: item.body, tag: item.id });
            }
            timers.delete(item.id);
          }, delay),
        );
      }
    },
    cancelAll,
    // Notifikasi web tidak punya tombol aksi yang andal; aksi hanya ada di Android/Windows.
    onAction: () => () => undefined,
  };
}
