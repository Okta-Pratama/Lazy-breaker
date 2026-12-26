import type { Unsubscribe } from '../types';

export interface WakePermissions {
  /** `AlarmManager.canScheduleExactAlarms()` (wajib). */
  exactAlarm: boolean;
  /** `NotificationManager.canUseFullScreenIntent()` (wajib agar layar alarm muncul saat terkunci). */
  fullScreenIntent: boolean;
  notifications: boolean;
  /** Hanya dibutuhkan alarm bertantangan kamera; tanpa ini tantangan diganti matematika. */
  camera: boolean;
}

export type WakePermissionType = keyof WakePermissions;

/** Konfigurasi dari `buildWakeNativeConfig` (core). Native menolak versi yang tidak dikenal. */
export interface WakeNativeConfigPayload {
  version: number;
  [key: string]: unknown;
}

export interface WakeStatus {
  configGeneratedAt: string | null;
  /** Alarm terdekat yang sudah dijadwalkan di `AlarmManager`. */
  next: { alarmId: string; at: string } | null;
}

export interface WakePullResult {
  /** Log mentah dari native; divalidasi `wakeLogRecordSchema` (core) oleh pemanggil. */
  logs: unknown[];
  cursor: string;
}

export interface WakeTestOptions {
  /** Alarm yang suaranya dipakai; tanpa id = suara bawaan. */
  alarmId?: string;
  /** Uji bunyi: berhenti sendiri setelah N detik (tanpa tantangan). */
  seconds: number;
  /** Suara dan volume yang belum tersimpan (tombol Dengarkan di formulir); menang atas `alarmId`. */
  sound?: string;
  volumePercent?: number;
}

// Wake Up (Android saja, 08)
export interface WakeAlarmPort {
  isSupported(): boolean;
  getPermissionStatus(): Promise<WakePermissions>;
  /** Buka layar pengaturan sistem; untuk kamera menampilkan dialog izin runtime. */
  openPermissionSettings(type: WakePermissionType): Promise<void>;
  /** Kirim konfigurasi lengkap; native menjadwalkan ulang semua alarm. Idempoten. */
  applyConfig(config: WakeNativeConfigPayload): Promise<void>;
  getStatus(): Promise<WakeStatus>;
  /** Uji bunyi singkat dengan volume & suara sungguhan. */
  testRing(options: WakeTestOptions): Promise<void>;
  /** Tarik log alarm sejak cursor (`null` = semua). */
  pullLogs(sinceCursor: string | null): Promise<WakePullResult>;
  /** Alarm baru saja dimatikan: buka layar pagi (08 §7). */
  onDismissed(cb: (e: { logId: string }) => void): Unsubscribe;
}
