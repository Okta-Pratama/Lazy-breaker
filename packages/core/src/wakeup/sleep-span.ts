import type { Occurrence } from '../schedule';

export interface SleepSpan {
  start: Date;
  /** Lamanya sampai alarm berbunyi. */
  minutes: number;
}

const MINUTE = 60_000;
/** Bangun sedikit lewat dari rencana masih bangun tidur; lebih dari ini alarmnya untuk hal lain. */
const LATE_MINUTES = 2 * 60;
const SHORTEST_MINUTES = 60;
/** Muka jam hanya 12 jam: lebih dari itu lengkungnya menimpa dirinya sendiri. */
const DIAL_MINUTES = 12 * 60;

/** Tidur yang diakhiri alarm pada [at] (About #265); `null` bila alarmnya bukan alarm bangun. */
export function sleepBefore(
  at: Date,
  occurrences: readonly Pick<Occurrence, 'kind' | 'start' | 'end'>[],
): SleepSpan | null {
  let last: Date | null = null;
  for (const { kind, start, end } of occurrences) {
    if (kind !== 'sleep' || start >= at) continue;
    if (at.getTime() - end.getTime() > LATE_MINUTES * MINUTE) continue;
    if (!last || start > last) last = start;
  }
  if (!last) return null;
  const minutes = Math.round((at.getTime() - last.getTime()) / MINUTE);
  return minutes >= SHORTEST_MINUTES && minutes < DIAL_MINUTES ? { start: last, minutes } : null;
}
