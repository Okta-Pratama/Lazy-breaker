/**
 * Deteksi idle untuk timer (11-fitur-tim §5.3). Waktu tidak pernah diambil langsung: input terakhir
 * dan "sekarang" disuntikkan, sehingga logika yang sama dipakai web, Android, dan Windows.
 */
/** ISO string, Date, atau ms epoch (dari IdlePort). */
type Instant = Date | string | number;

const ms = (value: Instant): number =>
  typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? Date.parse(value)
      : value.getTime();

export const DEFAULT_IDLE_MINUTES = 5;
export const MIN_IDLE_MINUTES = 1;
export const MAX_IDLE_MINUTES = 30;

/** Batas idle dari `spaces.settings.idleMinutes` (nilai luar bisa rusak/kosong). */
export function clampIdleMinutes(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_IDLE_MINUTES;
  return Math.min(MAX_IDLE_MINUTES, Math.max(MIN_IDLE_MINUTES, Math.round(value)));
}

/**
 * Bila input terakhir sudah lebih lama dari batas, idle dianggap mulai SEJAK input terakhir
 * (bukan sejak batas tercapai), karena menit tunggu itu pun tidak dipakai bekerja.
 */
export function idleSince(input: {
  lastInputAt: Instant;
  now: Instant;
  idleMinutes: number;
  startedAt?: Instant;
}): Date | null {
  const now = ms(input.now);
  const last = Math.max(ms(input.lastInputAt), input.startedAt ? ms(input.startedAt) : -Infinity);
  if (now - last < input.idleMinutes * 60_000) return null;
  return new Date(last);
}

export type IdleChoice = 'discard_continue' | 'keep' | 'discard_stop';

export type IdlePatch = { idle_seconds: number; idle_kept_seconds: number } | { ended_at: string };

/**
 * Jawaban dialog idle → kolom sesi yang diubah. Sesi yang ditutup tanpa jawaban diperlakukan
 * sebagai `discard_continue` (idle dibuang), sesuai spesifikasi.
 */
export function resolveIdle(
  session: { idle_seconds: number; idle_kept_seconds: number },
  input: {
    idleFrom: Instant;
    returnedAt: Instant;
    choice: IdleChoice;
    /** Istirahat di dalam rentang itu: sudah tidak dihitung, jadi bukan bagian dari diamnya. */
    breakSeconds?: number;
  },
): IdlePatch {
  if (input.choice === 'discard_stop') {
    return { ended_at: new Date(ms(input.idleFrom)).toISOString() };
  }
  const away = Math.floor((ms(input.returnedAt) - ms(input.idleFrom)) / 1000);
  const idle = Math.max(0, away - (input.breakSeconds ?? 0));
  return {
    idle_seconds: session.idle_seconds + idle,
    idle_kept_seconds: session.idle_kept_seconds + (input.choice === 'keep' ? idle : 0),
  };
}
