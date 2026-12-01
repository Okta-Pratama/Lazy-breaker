import type { Unsubscribe } from '../types';

// diperjelas di Fase 3 (jadwal & sholat)
export interface PlannedNotification {
  id: string;
  title: string;
  body: string;
  /** Waktu tampil, ISO UTC. */
  at: string;
  actions?: Array<'done' | 'snooze' | 'skip'>;
  data?: Record<string, string>;
}

export interface NotificationActionEvent {
  notificationId: string;
  action: 'tap' | 'done' | 'snooze' | 'skip';
}

// Notifikasi terjadwal (pengingat jadwal & sholat)
export interface NotificationsPort {
  requestPermission(): Promise<PermissionState>;
  /** Mengganti SELURUH rencana notifikasi untuk horizon tertentu (idempoten). */
  replacePlan(items: PlannedNotification[]): Promise<void>;
  cancelAll(): Promise<void>;
  onAction(cb: (e: NotificationActionEvent) => void): Unsubscribe; // Selesai / Tunda / Lewati
}
