import type { NotificationActionEvent, NotificationsPort } from '../../ports';

// Batas setTimeout di browser (~24,8 hari). Yang lebih jauh dijadwalkan ulang saat app dibuka.
const MAX_DELAY_MS = 2_147_483_647;

function permissionOf(value: NotificationPermission): PermissionState {
  return value === 'default' ? 'prompt' : value;
}

/** Notification API + setTimeout: hanya berbunyi selama tab terbuka (01 §3). */
export function createWebNotifications(now: () => number = () => Date.now()): NotificationsPort {
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const listeners = new Set<(e: NotificationActionEvent) => void>();

  const cancelAll = () => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    return Promise.resolve();
  };

  const show = (id: number, title: string, body: string, data: Record<string, string>) => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const shown = new Notification(title, { body, tag: String(id) });
    shown.onclick = () => {
      window.focus();
      for (const cb of listeners) cb({ id, action: 'tap', data });
    };
  };

  return {
    setup: () => Promise.resolve(),
    checkPermission() {
      return Promise.resolve(
        typeof Notification === 'undefined' ? 'denied' : permissionOf(Notification.permission),
      );
    },
    async requestPermission() {
      if (typeof Notification === 'undefined') return 'denied';
      return permissionOf(await Notification.requestPermission());
    },
    // Tidak ada alarm sistem di web; pengingat memang hanya selama tab terbuka.
    checkExactAlarm: () => Promise.resolve('granted'),
    openExactAlarmSettings: () => Promise.resolve(),
    async replacePlan(items) {
      await cancelAll();
      if (typeof Notification === 'undefined') return;
      for (const item of items) {
        const delay = Date.parse(item.at) - now();
        if (Number.isNaN(delay) || delay < 0 || delay > MAX_DELAY_MS) continue;
        timers.set(
          item.id,
          setTimeout(() => {
            timers.delete(item.id);
            show(item.id, item.title, item.body, item.data);
          }, delay),
        );
      }
    },
    cancelAll,
    showNow(item) {
      show(item.id, item.title, item.body, item.data);
      return Promise.resolve();
    },
    // Notifikasi web tidak punya tombol aksi yang andal; hanya "tap" yang dilaporkan.
    onAction(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}
