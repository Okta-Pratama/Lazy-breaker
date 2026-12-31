import {
  LocalNotifications,
  type LocalNotificationSchema,
  type PermissionStatus,
} from '@capacitor/local-notifications';
import type { PluginListenerHandle } from '@capacitor/core';
import type {
  NotificationActionEvent,
  NotificationActionId,
  NotificationChannelId,
  NotificationsPort,
  PlannedNotification,
} from '../../ports';

/** Android mengenal tombol per kelompok, bukan per notifikasi. */
const ACTION_TYPES: Readonly<Record<string, readonly NotificationActionId[]>> = {
  'lb-reminder': ['done', 'snooze', 'skip'],
  'lb-task': ['finish'],
  'lb-bill': ['paid'],
};
const ACTIONS = Object.values(ACTION_TYPES).flat();

/** Gambar di kanan notifikasi (`res/drawable-nodpi`, PNG karena plugin tidak bisa membaca vektor). */
const ICONS: Readonly<Record<NotificationChannelId, string>> = {
  jadwal: 'ic_notice_schedule',
  rangkaian: 'ic_notice_schedule',
  sholat: 'ic_notice_prayer',
  uang: 'ic_notice_money',
  tugas: 'ic_notice_task',
  ruang: 'ic_notice_team',
  coach: 'ic_notice_advice',
};

function actionTypeOf(actions: readonly NotificationActionId[]): string | undefined {
  const [first] = actions;
  return first && Object.keys(ACTION_TYPES).find((id) => ACTION_TYPES[id]?.includes(first));
}

type Plugin = typeof LocalNotifications;

function permissionOf(status: PermissionStatus): PermissionState {
  const display: string = status.display;
  if (display === 'granted' || display === 'denied') return display;
  return 'prompt';
}

function readData(extra: unknown): Record<string, string> {
  if (!extra || typeof extra !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(extra)) {
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

export function toLocalNotification(item: PlannedNotification): LocalNotificationSchema {
  const actionTypeId = actionTypeOf(item.actions);
  return {
    id: item.id,
    title: item.title,
    body: item.body,
    channelId: item.channel,
    largeIcon: ICONS[item.channel],
    ...(actionTypeId ? { actionTypeId } : {}),
    extra: item.data,
    autoCancel: true,
    // allowWhileIdle: tetap berbunyi saat HP Doze (03 §6); izin exact alarm membuatnya tepat waktu.
    schedule: { at: new Date(item.at), allowWhileIdle: true },
  };
}

/**
 * `@capacitor/local-notifications`: alarm sistem, tetap ada setelah reboot (receiver boot
 * bawaan plugin). Channel: jadwal (default), sholat, uang, tugas, rangkaian (prioritas tinggi).
 */
export function createAndroidNotifications(plugin: Plugin = LocalNotifications): NotificationsPort {
  // Satu pendengar native untuk semua. Bila aplikasi dibuka oleh ketukan notifikasi, Android hanya
  // meneruskan ketukan itu ke pendengar PERTAMA; bagian lain yang mendengarkan tidak akan tahu.
  const listeners = new Set<(event: NotificationActionEvent) => void>();
  let handle: Promise<PluginListenerHandle> | undefined;
  const listen = () => {
    handle = plugin.addListener('localNotificationActionPerformed', ({ actionId, notification }) => {
      const event: NotificationActionEvent = {
        id: notification.id,
        action: ACTIONS.find((a) => a === actionId) ?? 'tap',
        data: readData(notification.extra),
        shown: { title: notification.title, body: notification.body },
      };
      for (const listener of [...listeners]) listener(event);
    });
  };
  const stop = () => {
    void handle?.then((h) => h.remove());
    handle = undefined;
  };
  return {
    async setup(texts) {
      await Promise.all([
        plugin.createChannel({ id: 'jadwal', ...texts.channels.jadwal, importance: 4 }),
        plugin.createChannel({ id: 'sholat', ...texts.channels.sholat, importance: 4 }),
        plugin.createChannel({ id: 'uang', ...texts.channels.uang, importance: 4 }),
        plugin.createChannel({ id: 'tugas', ...texts.channels.tugas, importance: 4 }),
        plugin.createChannel({ id: 'ruang', ...texts.channels.ruang, importance: 3 }),
        plugin.createChannel({ id: 'coach', ...texts.channels.coach, importance: 3 }),
        plugin.createChannel({
          id: 'rangkaian',
          ...texts.channels.rangkaian,
          importance: 5,
          vibration: true,
        }),
      ]);
      await plugin.registerActionTypes({
        types: Object.entries(ACTION_TYPES).map(([type, actions]) => ({
          id: type,
          actions: actions.map((id) => ({ id, title: texts.actions[id] })),
        })),
      });
    },
    async checkPermission() {
      return permissionOf(await plugin.checkPermissions());
    },
    async requestPermission() {
      return permissionOf(await plugin.requestPermissions());
    },
    async checkExactAlarm() {
      const { exact_alarm } = await plugin.checkExactNotificationSetting();
      return exact_alarm === 'granted' ? 'granted' : 'denied';
    },
    async openExactAlarmSettings() {
      await plugin.changeExactNotificationSetting();
    },
    async replacePlan(items) {
      // Batalkan yang tertunda lalu jadwalkan ulang: id stabil, jadi hasilnya idempoten.
      const pending = await plugin.getPending();
      if (pending.notifications.length > 0) {
        await plugin.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      }
      if (items.length > 0) {
        await plugin.schedule({ notifications: items.map(toLocalNotification) });
      }
    },
    async showNow(item) {
      // Tanpa `schedule`: plugin menampilkannya seketika.
      await plugin.schedule({
        notifications: [
          {
            id: item.id,
            title: item.title,
            body: item.body,
            channelId: item.channel,
            largeIcon: ICONS[item.channel],
            extra: item.data,
            autoCancel: true,
          },
        ],
      });
    },
    async cancelAll() {
      const pending = await plugin.getPending();
      if (pending.notifications.length > 0) {
        await plugin.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      }
    },
    onAction(cb) {
      // Dibungkus, supaya fungsi yang sama yang didaftarkan dua kali tetap bisa dilepas satu-satu.
      const listener = (event: NotificationActionEvent) => cb(event);
      listeners.add(listener);
      if (listeners.size === 1) listen();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
  };
}
