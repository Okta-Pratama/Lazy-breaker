import {
  addDays,
  localTimeOf,
  parseClock,
  zonedDateTimeToInstant,
  type LocalDay,
  type Range,
} from '@lazy-breaker/core';

/** `HH:MM[:SS]` → `HH:MM` (kolom `time` Postgres datang dengan detik). */
export function shortClock(clock: string): string {
  return clock.slice(0, 5);
}

/**
 * Hari lokal "aktif" dengan batas hari pengguna (default 04:00, `profiles.day_start_time`):
 * pukul 02:00 masih dihitung hari kemarin, supaya begadang tidak memecah linimasa (03 §8).
 */
export function currentLocalDay(now: Date, timeZone: string, dayStart: string): LocalDay {
  const { day, minutes } = localTimeOf(now, timeZone);
  return minutes < parseClock(shortClock(dayStart)) ? addDays(day, -1) : day;
}

/** Rentang instan satu hari lokal, dari batas hari sampai batas hari berikutnya. */
export function dayRange(day: LocalDay, timeZone: string, dayStart: string): Range {
  const clock = shortClock(dayStart);
  return {
    start: zonedDateTimeToInstant(day, clock, timeZone),
    end: zonedDateTimeToInstant(addDays(day, 1), clock, timeZone),
  };
}

/** Rentang beberapa hari lokal berturut-turut. */
export function daysRange(
  first: LocalDay,
  days: number,
  timeZone: string,
  dayStart: string,
): Range {
  return {
    start: dayRange(first, timeZone, dayStart).start,
    end: dayRange(addDays(first, days - 1), timeZone, dayStart).end,
  };
}

export function formatClock(instant: Date, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);
}

export function formatDay(
  day: LocalDay,
  locale: string,
  style: 'long' | 'short' | 'weekday' = 'long',
): string {
  // Tengah hari UTC supaya tanggal tidak bergeser di zona mana pun saat diformat sebagai UTC.
  const date = new Date(`${day}T12:00:00Z`);
  const options: Intl.DateTimeFormatOptions =
    style === 'long'
      ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }
      : style === 'short'
        ? { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }
        : { weekday: 'short', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(locale, options).format(date);
}

/** Menit antara dua instan, dibulatkan ke atas (hitung mundur "18 menit lagi"). */
export function minutesUntil(from: Date, to: Date): number {
  return Math.ceil((to.getTime() - from.getTime()) / 60_000);
}
