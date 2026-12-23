import type { NotificationActionEvent, NotificationsPort } from '../../ports';

// Batas setTimeout di browser (~24,8 hari). Yang lebih jauh dijadwalkan ulang saat app dibuka.
const MAX_DELAY_MS = 2_147_483_647;

function permissionOf(value: NotificationPermission): PermissionState {
  return value === 'default' ? 'prompt' : value;
}

/** Pesan dari `notification-sw.js` saat notifikasi lewat service worker diketuk. */
interface WorkerTap {
  type: 'lb-notification-tap';
  id: number;
  data: Record<string, string>;
}

function isWorkerTap(value: unknown): value is WorkerTap {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'lb-notification-tap' &&
    typeof (value as { id?: unknown }).id === 'number'
  );
}

export interface WebNotificationOptions {
  /** Service worker cadangan untuk browser yang menolak `new Notification()` (Chrome Android). */
  serviceWorkerUrl?: string;
}

/** Notification API + setTimeout: hanya berbunyi selama tab terbuka (01 §3). */
export function createWebNotifications(
  now: () => number = () => Date.now(),
  { serviceWorkerUrl = '/notification-sw.js' }: WebNotificationOptions = {},
): NotificationsPort {
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const listeners = new Set<(e: NotificationActionEvent) => void>();
  const emit = (event: NotificationActionEvent) => {
    for (const cb of listeners) cb(event);
  };

  // Satu scope hanya punya satu service worker: kalau `sw.js` (mode offline) sudah terpasang, itu
  // yang dipakai. Mendaftarkan `notification-sw.js` akan menggantikannya.
  let worker: Promise<ServiceWorkerRegistration> | null = null;
  const workerRegistration = () => {
    if (!worker) {
      const container = navigator.serviceWorker;
      container.addEventListener('message', (event: MessageEvent<unknown>) => {
        if (!isWorkerTap(event.data)) return;
        emit({ id: event.data.id, action: 'tap', data: event.data.data });
      });
      worker = container
        .getRegistration()
        .then((existing) => existing ?? container.register(serviceWorkerUrl))
        .then(() => container.ready);
    }
    return worker;
  };

  const cancelAll = () => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    return Promise.resolve();
  };

  const show = (id: number, title: string, body: string, data: Record<string, string>) => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    let shown: Notification;
    try {
      shown = new Notification(title, { body, tag: String(id) });
    } catch (error) {
      // Chrome Android: "Illegal constructor. Use ServiceWorkerRegistration.showNotification()".
      if (!(error instanceof TypeError) || !('serviceWorker' in navigator)) return;
      void workerRegistration()
        .then((registration) =>
          registration.showNotification(title, { body, tag: String(id), data: { id, data } }),
        )
        .catch(() => undefined);
      return;
    }
    shown.onclick = () => {
      window.focus();
      emit({ id, action: 'tap', data });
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
