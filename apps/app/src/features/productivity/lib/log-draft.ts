import { addDays, localTimeOf, zonedDateTimeToInstant } from '@lazy-breaker/core';
import { toDateTimeInput } from './format';

/** Isian catatan waktu yang sudah lewat, untuk mencatat manual dan mengubah. */
export interface LogDraft {
  note: string;
  typeId: string;
  day: string;
  start: string;
  end: string;
}

const FIVE_MINUTES = 5 * 60_000;
const NEW_MINUTES = 30;

export function clockParts(iso: string | null, timeZone: string): { day: string; clock: string } {
  const [day = '', clock = ''] = toDateTimeInput(iso, timeZone).split('T');
  return { day, clock };
}

/** Yang lupa dicatat biasanya baru saja selesai: setengah jam terakhir, dibulatkan ke 5 menit. */
export function newLogDraft(now: Date, timeZone: string, typeId: string): LogDraft {
  const end = new Date(Math.floor(now.getTime() / FIVE_MINUTES) * FIVE_MINUTES);
  const start = new Date(end.getTime() - NEW_MINUTES * 60_000);
  const from = clockParts(start.toISOString(), timeZone);
  return {
    note: '',
    typeId,
    day: localTimeOf(start, timeZone).day,
    start: from.clock,
    end: clockParts(end.toISOString(), timeZone).clock,
  };
}

/**
 * Waktu mulai dan selesainya; `null` bila belum terisi lengkap. Jam selesai yang lebih awal dari jam
 * mulai berarti lewat tengah malam.
 */
export function draftTimes(
  draft: LogDraft,
  timeZone: string,
): { startedAt: Date; endedAt: Date } | null {
  try {
    const endDay = draft.end < draft.start ? addDays(draft.day, 1) : draft.day;
    return {
      startedAt: zonedDateTimeToInstant(draft.day, draft.start, timeZone),
      endedAt: zonedDateTimeToInstant(endDay, draft.end, timeZone),
    };
  } catch {
    return null;
  }
}
