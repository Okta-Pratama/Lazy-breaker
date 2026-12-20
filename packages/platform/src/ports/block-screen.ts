import type { Unsubscribe } from '../types';

// Layar blokir Lazy Guard Windows (04 §5): jendela Tauri layar penuh yang merender rute `/block`.
// Android memakai BlockActivity native, jadi port ini hanya diimplementasikan desktop.

/** Isi layar blokir dari `engine.rs` (`BlockScreen`). */
export interface BlockScreen {
  appId: string;
  appName: string;
  /** Alasan `decideBlock` (`quota_exhausted`, `schedule_strict`, …) atau `test`. */
  reason: string;
  emergencyAllowed: boolean;
  windowTitle: string | null;
  sessionName: string | null;
  productiveMinutes: number;
  requiredMinutes: number;
  unlockMinutes: number;
  waitSeconds: number;
  grantMinutes: number;
  maxPerDay: number;
  /** Hari produktif `YYYY-MM-DD`. */
  day: string;
  /** Kapan aplikasi ditutup paksa (ISO), bila hitung mundur berjalan. */
  killAt: string | null;
}

export interface BlockScreenPort {
  isSupported(): boolean;
  /** Isi yang sedang tampil (`null` = tidak ada blokir aktif). */
  current(): Promise<BlockScreen | null>;
  onChange(cb: (screen: BlockScreen) => void): Unsubscribe;
  close(): Promise<void>;
  /** `true` bila Akses Darurat diberikan (jatah dicek ulang di native). */
  emergencyUnlock(): Promise<boolean>;
  /** Tutup layar blokir lalu buka rute ini di jendela utama. */
  openRoute(route: string): Promise<void>;
}
