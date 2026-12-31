import type { Unsubscribe } from '../types';

export type NotificationChannelId =
  'jadwal' | 'sholat' | 'rangkaian' | 'uang' | 'tugas' | 'ruang' | 'coach';
export type NotificationActionId = 'done' | 'snooze' | 'skip' | 'finish' | 'paid';

/** Satu notifikasi terjadwal. Teks sudah jadi (i18n dirakit di aplikasi). */
export interface PlannedNotification {
  /** Bilangan bulat positif 31-bit, stabil per kejadian + offset (03 §6). */
  id: number;
  channel: NotificationChannelId;
  title: string;
  body: string;
  /** Waktu tampil, ISO UTC. */
  at: string;
  actions: NotificationActionId[];
  /** Data kembali saat aksi ditekan (mis. kunci kejadian). */
  data: Record<string, string>;
}

/** Notifikasi yang tampil sekarang juga (kejadian ruang tim dari sync, 11 §4). */
export type InstantNotification = Omit<PlannedNotification, 'at' | 'actions'>;

export interface NotificationActionEvent {
  id: number;
  action: 'tap' | NotificationActionId;
  data: Record<string, string>;
  /** Isi yang tampil, supaya bisa ditunda walau rencananya sudah diganti yang baru. */
  shown?: { title: string; body: string };
}

/** Teks tetap dari i18n untuk channel & tombol aksi (Android); platform lain mengabaikan. */
export interface NotificationTexts {
  channels: Record<NotificationChannelId, { name: string; description: string }>;
  actions: Record<NotificationActionId, string>;
}

// Notifikasi terjadwal (pengingat jadwal & sholat)
export interface NotificationsPort {
  /** Siapkan channel & tipe aksi. Aman dipanggil berulang. */
  setup(texts: NotificationTexts): Promise<void>;
  checkPermission(): Promise<PermissionState>;
  requestPermission(): Promise<PermissionState>;
  /** Android 12+: izin alarm tepat waktu; tanpa itu pengingat bisa telat beberapa menit. */
  checkExactAlarm(): Promise<PermissionState>;
  openExactAlarmSettings(): Promise<void>;
  /** Mengganti SELURUH rencana notifikasi (idempoten). */
  replacePlan(items: PlannedNotification[]): Promise<void>;
  cancelAll(): Promise<void>;
  /** Tampilkan sekarang tanpa mengubah rencana. Diam saja bila izin belum diberikan. */
  showNow(item: InstantNotification): Promise<void>;
  onAction(cb: (e: NotificationActionEvent) => void): Unsubscribe; // Selesai / Tunda / Lewati
}
