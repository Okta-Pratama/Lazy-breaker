import type { Unsubscribe } from '../types';

// Tipe di file ini diperjelas di Fase 6 (Android) dan Fase 7 (Windows).
export interface GuardPermissions {
  usageAccess: boolean;
  overlay: boolean;
  notifications: boolean;
  battery: boolean;
}

export interface InstalledApp {
  /** Android: package name; Windows: nama proses (mis. `steam.exe`). */
  id: string;
  label: string;
  iconDataUrl?: string;
}

export interface GuardNativeConfig {
  version: number;
  /** Bentuk pasti konfigurasi ditetapkan di Fase 6. */
  payload: Record<string, unknown>;
}

export interface UsageRecord {
  appId: string;
  day: string;
  seconds: number;
}

export interface GuardEventRecord {
  id: string;
  appId: string;
  kind: string;
  at: string;
}

export interface GuardLiveEvent {
  kind: 'blocked' | 'warning' | 'emergency' | 'quota-updated';
  appId?: string;
  at: string;
}

// Lazy Guard
export interface GuardPort {
  isSupported(): boolean;
  getPermissionStatus(): Promise<GuardPermissions>; // usageAccess, overlay, notifications, battery
  openPermissionSettings(p: keyof GuardPermissions): Promise<void>;
  listInstalledApps(): Promise<InstalledApp[]>; // Android: aplikasi launcher; Windows: proses/shortcut
  /** Kirim konfigurasi lengkap ke native (aturan, kuota, jadwal kunci). Idempoten. */
  applyConfig(config: GuardNativeConfig): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  /** Tarik log pemakaian & event dari native sejak cursor. */
  pullUsage(sinceIso: string): Promise<{ usage: UsageRecord[]; events: GuardEventRecord[] }>;
  onEvent(cb: (e: GuardLiveEvent) => void): Unsubscribe; // blocked, warning, emergency, dll.
}
