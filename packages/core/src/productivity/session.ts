/**
 * Hitungan sesi aktivitas (05 §3). Durasi selalu dihitung dari stempel waktu tersimpan, bukan dari
 * timer yang terus berdetak, supaya sesi tetap akurat walau aplikasi ditutup atau pindah perangkat.
 */
type Instant = Date | string;

const ms = (value: Instant): number =>
  typeof value === 'string' ? Date.parse(value) : value.getTime();
const seconds = (fromMs: number, toMs: number): number =>
  Math.max(0, Math.floor((toMs - fromMs) / 1000));

export interface SessionTimes {
  started_at: Instant;
  ended_at: Instant | null;
}

export interface SessionCounters extends SessionTimes {
  paused_seconds: number;
  idle_seconds: number;
  idle_kept_seconds: number;
}

/** Durasi kotor (detik) sampai `ended_at`, atau sampai `now` bila masih berjalan. */
export function elapsedSeconds(session: SessionTimes, now: Instant): number {
  return seconds(ms(session.started_at), ms(session.ended_at ?? now));
}

/** Jeda tersimpan + jeda yang sedang berjalan (`pausedAt` hanya disimpan lokal). */
export function pausedSecondsAt(stored: number, pausedAt: Instant | null, now: Instant): number {
  return stored + (pausedAt === null ? 0 : seconds(ms(pausedAt), ms(now)));
}

/** `active = durasi − jeda − idle yang dibuang` (idle yang dipilih "tetap hitung" tidak dikurangi). */
export function activeSeconds(session: SessionCounters, now: Instant): number {
  const discardedIdle = Math.max(0, session.idle_seconds - session.idle_kept_seconds);
  return Math.max(0, elapsedSeconds(session, now) - session.paused_seconds - discardedIdle);
}

export type LongSessionCheck =
  { state: 'ok' } | { state: 'ask'; stopAt: Date } | { state: 'stop'; endedAt: Date };

const HOUR = 3_600_000;

/**
 * Pengaman lupa matikan: setelah `maxSessionHours` (dihitung dari mulai atau dari jawaban
 * "masih jalan" terakhir) tanya pengguna; tanpa jawaban 1 jam, akhiri di interaksi terakhir.
 */
export function checkLongSession(input: {
  started_at: Instant;
  lastInteractionAt: Instant;
  maxSessionHours: number;
  now: Instant;
  confirmedAt?: Instant | null;
}): LongSessionCheck {
  const start = ms(input.started_at);
  const now = ms(input.now);
  const anchor = input.confirmedAt ? ms(input.confirmedAt) : start;
  const askAt = anchor + input.maxSessionHours * HOUR;
  if (now < askAt) return { state: 'ok' };
  const stopAt = askAt + HOUR;
  if (now < stopAt) return { state: 'ask', stopAt: new Date(stopAt) };
  // Paling sedikit satu detik: server menolak sesi yang berakhir tepat saat mulainya, dan itu terjadi
  // bila aplikasinya tidak disentuh lagi sesudah timer dimulai.
  const last = Math.min(Math.max(ms(input.lastInteractionAt), start + 1000), now);
  return { state: 'stop', endedAt: new Date(last) };
}

export interface PomodoroConfig {
  focus: number;
  shortBreak: number;
  longBreak: number;
  every: number;
}

export interface PomodoroState {
  phase: 'focus' | 'shortBreak' | 'longBreak';
  /** Siklus fokus ke-n (mulai 1). */
  cycle: number;
  /** Detik berjalan saat fase ini dimulai. */
  startSeconds: number;
  remainingSeconds: number;
  /** Total detik fokus sejauh ini (dihitung produktif). */
  focusSeconds: number;
  /** Total detik istirahat sejauh ini (tidak dihitung produktif; disimpan sebagai jeda). */
  breakSeconds: number;
}

/** Fase pomodoro dari detik berjalan (tanpa jeda manual). */
export function pomodoroState(runningSeconds: number, config: PomodoroConfig): PomodoroState {
  const focus = config.focus * 60;
  const short = config.shortBreak * 60;
  const long = config.longBreak * 60;
  const roundSeconds = config.every * focus + (config.every - 1) * short + long;

  let rest = Math.max(0, Math.floor(runningSeconds));
  const rounds = Math.floor(rest / roundSeconds);
  rest -= rounds * roundSeconds;
  let focusSeconds = rounds * config.every * focus;
  let breakSeconds = rounds * ((config.every - 1) * short + long);

  for (let i = 1; i <= config.every; i += 1) {
    const cycle = rounds * config.every + i;
    if (rest < focus) {
      return {
        phase: 'focus',
        cycle,
        startSeconds: focusSeconds + breakSeconds,
        remainingSeconds: focus - rest,
        focusSeconds: focusSeconds + rest,
        breakSeconds,
      };
    }
    rest -= focus;
    focusSeconds += focus;
    const isLong = i === config.every;
    const breakLength = isLong ? long : short;
    if (rest < breakLength) {
      return {
        phase: isLong ? 'longBreak' : 'shortBreak',
        cycle,
        startSeconds: focusSeconds + breakSeconds,
        remainingSeconds: breakLength - rest,
        focusSeconds,
        breakSeconds: breakSeconds + rest,
      };
    }
    rest -= breakLength;
    breakSeconds += breakLength;
  }
  // Tidak tercapai: sisa selalu < roundSeconds.
  /* v8 ignore next */
  throw new Error('unreachable');
}

export interface PomodoroTurn {
  at: Date;
  /** Yang dimulai pada `at`. */
  phase: PomodoroState['phase'];
  minutes: number;
}

/** Kapan fokus dan istirahat bergantian selama `hours` jam sejak mulai, untuk pengingatnya. */
export function pomodoroTurns(
  session: Pick<SessionCounters, 'started_at' | 'paused_seconds'>,
  config: PomodoroConfig,
  hours: number,
): PomodoroTurn[] {
  const start = ms(session.started_at) + session.paused_seconds * 1000;
  const limit = hours * 60;
  const turns: PomodoroTurn[] = [];
  let minute = 0;
  const add = (phase: PomodoroTurn['phase'], minutes: number) => {
    turns.push({ at: new Date(start + minute * 60_000), phase, minutes });
    minute += minutes;
  };
  for (let cycle = 1; minute <= limit; cycle += 1) {
    if (cycle > 1) add('focus', config.focus);
    else minute = config.focus;
    if (minute > limit) break;
    if (cycle % config.every === 0) add('longBreak', config.longBreak);
    else add('shortBreak', config.shortBreak);
  }
  return turns;
}

/**
 * Detik istirahat di antara dua waktu. Istirahat sudah dicatat sebagai jeda, jadi rentang diam yang
 * melewatinya tidak boleh memotongnya sekali lagi.
 */
export function breakSecondsBetween(
  session: SessionTimes & Pick<SessionCounters, 'paused_seconds'>,
  from: Instant,
  to: Instant,
  config: PomodoroConfig,
): number {
  const breaksUntil = (at: Instant) =>
    pomodoroState(elapsedSeconds(session, at) - session.paused_seconds, config).breakSeconds;
  return Math.max(0, breaksUntil(to) - breaksUntil(from));
}

/**
 * Kolom yang ditulis saat sesi diakhiri. Jeda yang masih berjalan dihitung sampai `endedAt`;
 * untuk pomodoro, waktu istirahat ikut dicatat sebagai jeda karena tidak dihitung produktif.
 */
export function finishSessionPatch(
  session: SessionCounters,
  input: { endedAt: Date; pausedAt: Instant | null; pomodoro?: PomodoroConfig },
): { ended_at: string; paused_seconds: number; active_seconds: number } {
  const ended = { ...session, ended_at: input.endedAt.toISOString() };
  let paused = pausedSecondsAt(session.paused_seconds, input.pausedAt, input.endedAt);
  if (input.pomodoro) {
    const running = Math.max(0, elapsedSeconds(ended, input.endedAt) - paused);
    paused += pomodoroState(running, input.pomodoro).breakSeconds;
  }
  return {
    ended_at: ended.ended_at,
    paused_seconds: paused,
    active_seconds: activeSeconds({ ...ended, paused_seconds: paused }, input.endedAt),
  };
}

export type ManualEntryError = 'duration' | 'future' | 'too_old';

const MAX_MANUAL_MINUTES = 12 * 60;
const MAX_MANUAL_AGE_DAYS = 30;

export function validateManualEntry(input: {
  startedAt: Instant;
  durationMinutes: number;
  now: Instant;
}): { ok: true } | { ok: false; error: ManualEntryError } {
  const { durationMinutes } = input;
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > MAX_MANUAL_MINUTES
  ) {
    return { ok: false, error: 'duration' };
  }
  const start = ms(input.startedAt);
  const now = ms(input.now);
  if (start + durationMinutes * 60_000 > now) return { ok: false, error: 'future' };
  if (now - start > MAX_MANUAL_AGE_DAYS * 24 * HOUR) return { ok: false, error: 'too_old' };
  return { ok: true };
}

/** Detik yang dihitung untuk kuota: menit manual per hari dibatasi `manualCountCapMinutes`. */
export function capManualSeconds(
  day: { manualSeconds: number; otherSeconds: number },
  capMinutes: number,
): number {
  return day.otherSeconds + Math.min(day.manualSeconds, capMinutes * 60);
}
