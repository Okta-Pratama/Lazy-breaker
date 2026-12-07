import { invoke } from '@tauri-apps/api/core';
import type { NotificationsPort, PlannedNotification } from '../../ports';

/** Bentuk yang diterima `scheduler.rs`: waktu sebagai milidetik epoch agar Rust tak perlu parse ISO. */
export interface DesktopPlanItem {
  id: number;
  title: string;
  body: string;
  atMs: number;
}

type Invoke = (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;

export function toDesktopItem(item: PlannedNotification): DesktopPlanItem | null {
  const atMs = Date.parse(item.at);
  return Number.isNaN(atMs) ? null : { id: item.id, title: item.title, body: item.body, atMs };
}

/**
 * Windows: rencana disimpan dan ditembakkan oleh `scheduler.rs` sebagai toast, termasuk saat
 * jendela tersembunyi di tray. Toast Windows di sini tanpa tombol aksi; check-in dari linimasa.
 */
export function createDesktopNotifications(call: Invoke = invoke): NotificationsPort {
  return {
    setup: () => Promise.resolve(),
    // Notifikasi Windows tidak meminta izin per aplikasi (diatur di Pengaturan Windows).
    checkPermission: () => Promise.resolve('granted'),
    requestPermission: () => Promise.resolve('granted'),
    checkExactAlarm: () => Promise.resolve('granted'),
    openExactAlarmSettings: () => Promise.resolve(),
    async replacePlan(items) {
      const plan = items.map(toDesktopItem).filter((i): i is DesktopPlanItem => i !== null);
      await call('notifications_replace_plan', { items: plan });
    },
    async cancelAll() {
      await call('notifications_cancel_all');
    },
    async showNow(item) {
      await call('notifications_show_now', { title: item.title, body: item.body });
    },
    onAction: () => () => undefined,
  };
}
