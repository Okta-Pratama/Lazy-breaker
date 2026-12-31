import { addDays, localTimeOf, zonedDateTimeToInstant } from '@lazy-breaker/core';

const MINUTE = 60_000;
const DAY_MINUTES = 1440;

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
    // Dipanggil di tiap langkah matahari terbit, sedangkan membuat pemformatnya mahal.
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
