import type { Unsubscribe } from '../types';

// Kontrak GuardPlugin (01-arsitektur §7), difinalkan di Fase 6. Windows (Fase 7) memakai port yang sama.
export interface GuardPermissions {
  usageAccess: boolean;
  overlay: boolean;
  notifications: boolean;
  ignoringBatteryOptimizations: boolean;
}

/** `battery` = daftar optimasi baterai; `appDetails` = info aplikasi (cadangan untuk OEM). */
export type GuardPermissionType =
  keyof Omit<GuardPermissions, 'ignoringBatteryOptimizations'> | 'battery' | 'appDetails';

export type GuardAppCategory = 'game' | 'social' | 'video' | 'chat' | 'browser' | 'other';

export interface InstalledApp {
  /** Android: package name; Windows: nama proses (mis. `steam.exe`). */
  id: string;
  label: string;
  category: GuardAppCategory;
  iconDataUrl?: string | null;
}

export interface GuardDeviceInfo {
  /** Huruf kecil, mis. `xiaomi`, `samsung` (untuk panduan merek HP). */
  manufacturer: string;
  brand: string;
  model: string;
  sdkInt: number;
  /** Flavor build Android. */
  store: 'play' | 'sideload';
}

export interface GuardStatus {
  /** Pengguna menyalakan Guard di perangkat ini. */
  enabled: boolean;
  /** Service native sedang berjalan sekarang. */
  running: boolean;
  /** Izin wajib (Usage Access + Overlay) lengkap. */
  canBlock: boolean;
  configGeneratedAt: string | null;
}

/** Konfigurasi dari `buildGuardNativeConfig` (core). Native menolak versi yang tidak dikenal. */
export interface GuardNativeConfigPayload {
  version: number;
  [key: string]: unknown;
}

export interface UsageRecord {
  /** Hari produktif lokal `YYYY-MM-DD`. */
  day: string;
  appId: string;
  seconds: number;
  launches: number;
  blocked: number;
}

export type GuardEventKind =
  | 'blocked'
  | 'warning'
  | 'emergency_unlock'
  | 'quota_exhausted'
  | 'lazy_lock'
  | 'permission_revoked'
  | 'service_stopped'
  | 'service_started'
  /** Hanya event langsung (tidak disimpan ke `guard_events`, 04 §2.7). */
  | 'session_interrupted';

export interface GuardEventRecord {
  /** UUID buatan native; dipakai sebagai id `guard_events` sehingga tarik ulang tidak menggandakan. */
  id: string;
  kind: GuardEventKind;
  appId: string | null;
  at: string;
  details: Record<string, unknown>;
}

/** Aplikasi terbatas terbuka saat sesi produktif berjalan (04 §2.7). */
export interface GuardInterruption {
  at: string;
  appId: string;
  /** `started_at` sesi yang terputus (bandingkan sebagai waktu, bukan string). */
  sessionStartedAt: string;
}

export interface GuardPullResult {
  usage: UsageRecord[];
  events: GuardEventRecord[];
  /** Interupsi yang belum diambil (bila event langsung terlewat karena WebView mati). */
  interruption: GuardInterruption | null;
  /** Simpan dan kirim sebagai `since` berikutnya. */
  cursor: string;
}

// Lazy Guard
export interface GuardPort {
  isSupported(): boolean;
  getPermissionStatus(): Promise<GuardPermissions>;
  openPermissionSettings(type: GuardPermissionType): Promise<void>;
  getDeviceInfo(): Promise<GuardDeviceInfo>;
  /** Android: aplikasi launcher (tanpa QUERY_ALL_PACKAGES); Windows: proses/shortcut. */
  listInstalledApps(): Promise<InstalledApp[]>;
  /** Telepon, SMS, peta, beranda, pengaturan, Lazy Breaker: tidak pernah diblokir. */
  getProtectedApps(): Promise<string[]>;
  /**
   * Windows: pilih `.exe` sendiri lewat dialog file (game yang tidak ada di Start Menu).
   * `null` = dibatalkan; ditolak bila exe dilindungi. Android/web: tidak didukung.
   */
  pickApp(): Promise<InstalledApp | null>;
  /** Kirim konfigurasi lengkap ke native (aturan, kuota, jadwal kunci). Idempoten. */
  applyConfig(config: GuardNativeConfigPayload): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  getStatus(): Promise<GuardStatus>;
  /** Tarik log pemakaian & event dari native sejak cursor (`null` = semua). */
  pullUsage(sinceIso: string | null): Promise<GuardPullResult>;
  /** Uji coba onboarding: aplikasi terbatas pertama yang dibuka dalam 1 menit diblokir 10 detik. */
  testBlock(): Promise<void>;
  onEvent(cb: (e: GuardEventRecord) => void): Unsubscribe;
  /** Rute dari layar blokir/notifikasi native (mis. `/focus?start=25`). */
  onNavigate(cb: (route: string) => void): Unsubscribe;
}
