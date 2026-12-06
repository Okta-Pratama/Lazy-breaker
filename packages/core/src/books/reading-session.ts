/**
 * Mesin status sesi Membaca otomatis (07 §4). Reducer murni: waktu (`at`, epoch ms)
 * selalu datang dari luar, jadi bisa dites tanpa jam sungguhan (CLAUDE.md §7).
 */

export interface ReadingSessionRules {
  /** Jeda otomatis setelah sekian menit tanpa ganti halaman/gulir (`readerIdlePauseMinutes`). */
  idlePauseMinutes: number;
  /** Di latar belakang lebih lama dari ini mengakhiri sesi. */
  backgroundEndSeconds: number;
  /** Jeda selama ini mengakhiri sesi, supaya reader yang ditinggal terbuka tidak "berjalan" selamanya. */
  idleEndMinutes: number;
  /** Sesi dengan waktu aktif di bawah ini dibuang. */
  minSeconds: number;
}

export const DEFAULT_READING_SESSION_RULES: ReadingSessionRules = {
  idlePauseMinutes: 3,
  backgroundEndSeconds: 60,
  idleEndMinutes: 30,
  minSeconds: 60,
};

export interface ReadingSessionState {
  status: 'running' | 'paused' | 'ended';
  startedAt: number;
  lastActivityAt: number;
  /** Awal jeda yang sedang berlangsung (karena idle atau aplikasi di latar). */
  pausedAt: number | null;
  /** Saat aplikasi pindah ke latar; null jika terlihat. */
  hiddenAt: number | null;
  pausedSeconds: number;
  endedAt: number | null;
}

export type ReadingSessionEvent =
  | { type: 'activity'; at: number }
  | { type: 'tick'; at: number }
  | { type: 'hidden'; at: number }
  | { type: 'visible'; at: number }
  | { type: 'close'; at: number };

export function startReadingSession(at: number): ReadingSessionState {
  return {
    status: 'running',
    startedAt: at,
    lastActivityAt: at,
    pausedAt: null,
    hiddenAt: null,
    pausedSeconds: 0,
    endedAt: null,
  };
}

const seconds = (fromMs: number, toMs: number) => Math.max(0, Math.round((toMs - fromMs) / 1000));

function end(state: ReadingSessionState, at: number): ReadingSessionState {
  // Ekor jeda tidak dihitung: sesi berakhir saat jeda dimulai.
  const endedAt = state.pausedAt ?? at;
  return { ...state, status: 'ended', endedAt, pausedAt: null, hiddenAt: null };
}

function pause(state: ReadingSessionState, at: number): ReadingSessionState {
  if (state.pausedAt !== null) return state;
  return { ...state, status: 'paused', pausedAt: at };
}

function resume(state: ReadingSessionState, at: number): ReadingSessionState {
  const pausedSeconds =
    state.pausedAt === null
      ? state.pausedSeconds
      : state.pausedSeconds + seconds(state.pausedAt, at);
  return {
    ...state,
    status: 'running',
    pausedAt: null,
    hiddenAt: null,
    pausedSeconds,
    lastActivityAt: at,
  };
}

/** Pemeriksaan waktu: idle → jeda, jeda/latar terlalu lama → selesai. */
function checkTimers(
  state: ReadingSessionState,
  at: number,
  rules: ReadingSessionRules,
): ReadingSessionState {
  let next = state;
  if (next.hiddenAt !== null && at - next.hiddenAt > rules.backgroundEndSeconds * 1000) {
    return end(next, at);
  }
  const idleLimit = next.lastActivityAt + rules.idlePauseMinutes * 60_000;
  if (next.status === 'running' && next.hiddenAt === null && at >= idleLimit) {
    // Jeda dihitung dari batas idle, bukan dari saat tick datang (tick bisa terlambat di latar).
    next = pause(next, idleLimit);
  }
  if (next.pausedAt !== null && at - next.pausedAt >= rules.idleEndMinutes * 60_000) {
    return end(next, at);
  }
  return next;
}

export function reduceReadingSession(
  state: ReadingSessionState,
  event: ReadingSessionEvent,
  rules: ReadingSessionRules = DEFAULT_READING_SESSION_RULES,
): ReadingSessionState {
  if (state.status === 'ended') return state;
  const checked = checkTimers(state, event.at, rules);
  if (checked.status === 'ended') return checked;

  switch (event.type) {
    case 'tick':
      return checked;
    case 'activity':
      // Event gulir yang terlambat datang saat di latar tidak membangunkan sesi.
      if (checked.hiddenAt !== null) return checked;
      return checked.status === 'paused'
        ? resume(checked, event.at)
        : { ...checked, lastActivityAt: event.at };
    case 'hidden':
      if (checked.hiddenAt !== null) return checked;
      return { ...pause(checked, event.at), hiddenAt: event.at };
    case 'visible':
      if (checked.hiddenAt === null) return checked;
      return resume(checked, event.at);
    case 'close':
      return end(checked, event.at);
  }
}

export type ReadingSessionResult =
  | { keep: false }
  | {
      keep: true;
      startedAt: number;
      endedAt: number;
      pausedSeconds: number;
      activeSeconds: number;
    };

/** Hasil akhir sesi untuk disimpan ke `activity_sessions`; sesi di bawah `minSeconds` dibuang. */
export function readingSessionResult(
  state: ReadingSessionState,
  rules: ReadingSessionRules = DEFAULT_READING_SESSION_RULES,
): ReadingSessionResult {
  if (state.status !== 'ended' || state.endedAt === null) {
    throw new Error('Sesi membaca belum berakhir');
  }
  const total = seconds(state.startedAt, state.endedAt);
  const pausedSeconds = Math.min(state.pausedSeconds, total);
  const activeSeconds = total - pausedSeconds;
  if (activeSeconds < rules.minSeconds) return { keep: false };
  return {
    keep: true,
    startedAt: state.startedAt,
    endedAt: state.endedAt,
    pausedSeconds,
    activeSeconds,
  };
}
