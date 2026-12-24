import { addDays, localTimeOf, zonedDateTimeToInstant } from '@lazy-breaker/core';

const MINUTE = 60_000;
export const DAY_MINUTES = 1440;
/** Garis hari contoh berakhir tengah malam. */
export const DAY_END = DAY_MINUTES;

const at = (hour: number, minute = 0) => hour * 60 + minute;

/** Hari contoh yang dilewati pengunjung saat menggulir, menurut jamnya. */
export const STOPS = [
  { key: 'wakeup', at: at(5, 30) },
  { key: 'routine', at: at(7) },
  { key: 'workspace', at: at(9) },
  { key: 'schedule', at: at(11, 30) },
  { key: 'finance', at: at(13) },
  { key: 'focus', at: at(14, 30) },
  { key: 'team', at: at(16, 30) },
  { key: 'books', at: at(18, 30) },
  { key: 'guard', at: at(20) },
  { key: 'sleep', at: at(22, 30) },
] as const;

export type StopKey = (typeof STOPS)[number]['key'];

export interface StopRow {
  key: StopKey;
  from: number;
  to: number;
}

export function stopRows(): StopRow[] {
  return STOPS.map((stop, i) => ({
    key: stop.key,
    from: stop.at,
    to: STOPS[i + 1]?.at ?? DAY_END,
  }));
}

/** Jam dinding pengunjung dan sisa harinya, dalam menit. */
export function leftToday(now: Date, timeZone: string): { minutes: number; left: number } {
  const { day, minutes } = localTimeOf(now, timeZone);
  const midnight = zonedDateTimeToInstant(addDays(day, 1), '00:00', timeZone);
  return { minutes, left: Math.floor((midnight.getTime() - now.getTime()) / MINUTE) };
}

const formats = new Map<string, Intl.DateTimeFormat>();

/** Menit sejak tengah malam → "14.30" (id) atau "14:30" (en). */
export function clockText(minutes: number, locale: string): string {
  let format = formats.get(locale);
  if (!format) {
    // Dipanggil di tiap gulir, sedangkan membuat pemformatnya mahal.
    format = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    formats.set(locale, format);
  }
  return format.format(Math.min(Math.floor(minutes), DAY_MINUTES - 1) * MINUTE);
}

/** Satu garis di hari pengunjung. */
export const DAY_STEP = 10;

/** Garis yang ditunjuk kursor di hari pengunjung, dan jaraknya dari sekarang (minus = sudah lewat). */
export function measureFrom(minute: number, now: number): { at: number; away: number } {
  if (Math.abs(minute - now) < DAY_STEP / 2) return { at: now, away: 0 };
  const at = Math.min(Math.max(Math.round(minute / DAY_STEP) * DAY_STEP, 0), DAY_MINUTES);
  return { at, away: at - now };
}

export interface Segment {
  /** Letaknya di garis, dalam piksel. */
  top: number;
  bottom: number;
  from: number;
  to: number;
}

/**
 * Jam yang ditunjuk jarum pada letak `y`. Tiap ruas punya skala sendiri, karena tingginya boleh
 * melar mengikuti isinya; jumlah garis di dalamnya tetap satu per sepuluh menit.
 */
export function minutesAt(segments: readonly Segment[], y: number): number {
  const first = segments[0];
  const last = segments.at(-1);
  if (!first || !last) return 0;
  if (y <= first.top || last.bottom <= first.top) return first.from;
  for (const s of segments) {
    if (y < s.bottom) {
      return s.from + ((y - s.top) / (s.bottom - s.top)) * (s.to - s.from);
    }
  }
  return last.to;
}
