import {
  addDays,
  dayOfWeek,
  localTimeOf,
  parseClock,
  zonedDateTimeToInstant,
  type LocalDay,
  type Occurrence,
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

/** Jam dinding digeser sekian menit; lewat tengah malam kembali dari 00:00. */
export function clockPlus(clock: string, minutes: number): string {
  const total = (((parseClock(clock) + minutes) % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Jam dinding tanpa tanggal (`08:00[:00]`), ditulis sama dengan di daftar: "08.00". */
export function formatWallClock(clock: string, locale: string): string {
  return formatClock(new Date(`2000-01-01T${shortClock(clock)}:00Z`), 'UTC', locale);
}

function zoneName(timeZone: string, locale: string): string {
  return (
    new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value ?? timeZone
  );
}

/**
 * Jadwal yang dibuat di zona lain (mis. WITA saat pengguna di WIB) tampil di zona pengguna,
 * ditambah jam aslinya: "07.00 WITA" (03 §8).
 */
export function otherZoneClock(
  occurrence: Pick<Occurrence, 'start' | 'allDay' | 'timeZone'>,
  timeZone: string,
  locale: string,
): string | null {
  const { start, allDay, timeZone: own } = occurrence;
  if (allDay || !own || own === timeZone) return null;
  return `${formatClock(start, own, locale)} ${zoneName(own, locale)}`;
}

export function formatDay(
  day: LocalDay,
  locale: string,
  /** `date`: tanpa nama hari, dengan tahun. */
  style: 'long' | 'medium' | 'short' | 'weekday' | 'date' = 'long',
): string {
  // Tengah hari UTC supaya tanggal tidak bergeser di zona mana pun saat diformat sebagai UTC.
  const date = new Date(`${day}T12:00:00Z`);
  const options: Intl.DateTimeFormatOptions =
    style === 'long'
      ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }
      : style === 'medium'
        ? { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }
        : style === 'short'
          ? { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }
          : style === 'date'
            ? { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
            : { weekday: 'short', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(locale, options).format(date);
}

/** Senin pada pekan yang memuat `day`. */
export function mondayOf(day: LocalDay): LocalDay {
  return addDays(day, -((dayOfWeek(day) + 6) % 7));
}

/** Tanggal 1 bulan sebelum atau sesudah bulan `day`. */
export function shiftMonth(day: LocalDay, delta: number): LocalDay {
  const date = new Date(`${day.slice(0, 7)}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 10);
}

/** "21–27 Desember", atau "28 Desember – 3 Januari" bila berganti bulan. */
export function formatDayRange(first: LocalDay, last: LocalDay, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).formatRange(new Date(`${first}T12:00:00Z`), new Date(`${last}T12:00:00Z`));
}

/** "Desember 2026", atau "Des 2026". */
export function formatMonth(
  day: LocalDay,
  locale: string,
  month: 'long' | 'short' = 'long',
): string {
  return new Intl.DateTimeFormat(locale, {
    month,
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`));
}

/** Menit antara dua instan, dibulatkan ke atas (hitung mundur "18 menit lagi"). */
export function minutesUntil(from: Date, to: Date): number {
  return Math.ceil((to.getTime() - from.getTime()) / 60_000);
}
