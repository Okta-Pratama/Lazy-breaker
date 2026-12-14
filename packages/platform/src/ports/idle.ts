// Idle (11-fitur-tim §5.3). Web: input di tab (5C). Android: layar mati/terkunci (Fase 6).
// Windows: input seluruh sistem lewat GetLastInputInfo (Fase 7). Sampai adapter native siap,
// Android & Windows memakai adapter web.

/** Satu input pengguna; `previous` = input sebelumnya, agar jeda panjang (tab disembunyikan) terlihat. */
export interface ActivityEvent {
  at: number;
  previous: number;
}

export interface IdlePort {
  /** Detik sejak input terakhir. */
  getIdleSeconds(): Promise<number>;
  /** Waktu input terakhir (ms epoch). */
  lastInputAt(): Promise<number>;
  /** Berlangganan input (dibatasi ±1×/detik); kembalikan fungsi untuk berhenti. */
  onActivity(listener: (event: ActivityEvent) => void): () => void;
}
