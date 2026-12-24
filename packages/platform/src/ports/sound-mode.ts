/** Konfigurasi dari `buildSoundConfig` (core). Native menolak versi yang tidak dikenal. */
export interface SoundConfigPayload {
  version: number;
  [key: string]: unknown;
}

/** Suara HP mengikuti jadwal (Android saja, About #167). */
export interface SoundModePort {
  isSupported(): boolean;
  /** Akses "Jangan Ganggu" sudah diberikan pengguna. */
  hasAccess(): Promise<boolean>;
  openAccessSettings(): Promise<void>;
  /** Kirim jam senyap lengkap; native memasang dan melepasnya sendiri. Idempoten. */
  applyConfig(config: SoundConfigPayload): Promise<void>;
}
