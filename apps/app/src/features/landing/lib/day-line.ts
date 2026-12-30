import { addDays, localTimeOf, zonedDateTimeToInstant } from '@lazy-breaker/core';

const MINUTE = 60_000;
export const DAY_MINUTES = 1440;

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
    // Dipanggil di tiap gerak kursor, sedangkan membuat pemformatnya mahal.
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
