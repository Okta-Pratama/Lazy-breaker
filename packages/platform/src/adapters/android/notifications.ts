import {
  LocalNotifications,
  type LocalNotificationSchema,
  type PermissionStatus,
} from '@capacitor/local-notifications';
import type {
  NotificationActionEvent,
  NotificationActionId,
  NotificationsPort,
  PlannedNotification,
} from '../../ports';

const ACTION_TYPE = 'lb-reminder';
const ACTIONS: readonly NotificationActionId[] = ['done', 'snooze', 'skip'];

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
  return {
    id: item.id,
    title: item.title,
    body: item.body,
    channelId: item.channel,
    ...(item.actions.length > 0 ? { actionTypeId: ACTION_TYPE } : {}),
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
        types: [
          {
            id: ACTION_TYPE,
            actions: ACTIONS.map((id) => ({ id, title: texts.actions[id] })),
          },
        ],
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
      let removed = false;
      let remove: (() => Promise<void>) | undefined;
      void plugin
        .addListener('localNotificationActionPerformed', (event) => {
          const action = ACTIONS.find((a) => a === event.actionId) ?? 'tap';
          const payload: NotificationActionEvent = {
            id: event.notification.id,
            action,
            data: readData(event.notification.extra),
          };
          cb(payload);
        })
        .then((handle) => {
          remove = () => handle.remove();
          if (removed) void remove();
        });
      return () => {
        removed = true;
        if (remove) void remove();
      };
    },
  };
}
