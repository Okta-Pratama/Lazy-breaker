/** Spesifikasi 06 §8: menyunting dianggap aktif bila ada perubahan dalam 2 menit terakhir. */
export const EDIT_IDLE_MS = 2 * 60_000;
/** Sesi menyunting yang lebih pendek dari ini tidak dicatat sebagai sesi produktif. */
export const MIN_RECORDED_EDIT_MS = 60_000;

export interface EditingClock {
  activeMs: number;
  startedAt: number | null;
  lastChangeAt: number | null;
}

export const emptyEditingClock = (): EditingClock => ({
  activeMs: 0,
  startedAt: null,
  lastChangeAt: null,
});

/**
 * Catat satu perubahan pada waktu `atMs`. Selang sejak perubahan sebelumnya ditambahkan bila
 * ≤ `idleMs`; selang yang lebih panjang berarti pengguna diam, jadi tidak dihitung.
 */
export function recordEdit(clock: EditingClock, atMs: number, idleMs = EDIT_IDLE_MS): EditingClock {
  if (clock.lastChangeAt === null) {
    return { activeMs: clock.activeMs, startedAt: atMs, lastChangeAt: atMs };
  }
  if (atMs < clock.lastChangeAt) return clock;
  const gap = atMs - clock.lastChangeAt;
  return {
    activeMs: clock.activeMs + (gap <= idleMs ? gap : 0),
    startedAt: clock.startedAt ?? atMs,
    lastChangeAt: atMs,
  };
}

export interface EditingSummary {
  startedAt: number;
  endedAt: number;
  activeSeconds: number;
  worthRecording: boolean;
}

/** Bahan sesi `workspace` (Fase 5E); null bila belum ada perubahan. */
export function editingSummary(
  clock: EditingClock,
  minMs = MIN_RECORDED_EDIT_MS,
): EditingSummary | null {
  if (clock.startedAt === null || clock.lastChangeAt === null) return null;
  return {
    startedAt: clock.startedAt,
    endedAt: clock.lastChangeAt,
    activeSeconds: Math.floor(clock.activeMs / 1000),
    worthRecording: clock.activeMs >= minMs,
  };
}
