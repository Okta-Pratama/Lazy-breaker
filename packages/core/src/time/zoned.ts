import type { LocalDay } from './local-day';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const partFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    partFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/** Jam dinding di `timeZone` untuk sebuah instan, dibaca sebagai milidetik "seolah UTC". */
function wallClockMs(instant: Date, timeZone: string): number {
  const parts: Record<string, number> = {};
  for (const p of partsFormatter(timeZone).formatToParts(instant)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  return Date.UTC(
    parts.year ?? 0,
    (parts.month ?? 1) - 1,
    parts.day ?? 1,
    parts.hour ?? 0,
    parts.minute ?? 0,
    parts.second ?? 0,
  );
}

/** Selisih zona terhadap UTC (menit) pada instan tertentu; WIB = 420. */
export function timeZoneOffsetMinutes(instant: Date, timeZone: string): number {
  const ms = Math.floor(instant.getTime() / 1000) * 1000;
  return Math.round((wallClockMs(new Date(ms), timeZone) - ms) / MINUTE);
}

/** `HH:MM` atau `HH:MM:SS` → menit sejak tengah malam (detik dibulatkan ke bawah). */
export function parseClock(clock: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(clock);
  if (!match) throw new RangeError(`Invalid clock: ${clock}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

function clockSeconds(clock: string): number {
  parseClock(clock);
  const [h = 0, m = 0, s = 0] = clock.split(':').map(Number);
  return h * 3600 + m * 60 + s;
}

function dayMs(day: LocalDay): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) throw new RangeError(`Invalid day: ${day}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function msToDay(ms: number): LocalDay {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Instan UTC untuk jam dinding `clock` pada hari lokal `day` di `timeZone`.
 * Jam yang tidak ada (lompatan DST) digeser maju; jam ganda memakai kejadian pertama.
 */
export function zonedDateTimeToInstant(day: LocalDay, clock: string, timeZone: string): Date {
  const wall = dayMs(day) + clockSeconds(clock) * 1000;
  // Dua putaran cukup: offset di sekitar tebakan pertama, lalu offset di hasilnya.
  const offset1 = timeZoneOffsetMinutes(new Date(wall), timeZone) * MINUTE;
  const guess = wall - offset1;
  const offset2 = timeZoneOffsetMinutes(new Date(guess), timeZone) * MINUTE;
  if (offset1 === offset2) {
    // Jam ganda: cek apakah offset sebelumnya (sebelum mundur) juga cocok → ambil yang lebih awal.
    const earlierOffset =
      timeZoneOffsetMinutes(new Date(guess - 3 * 60 * MINUTE), timeZone) * MINUTE;
    const earlier = wall - earlierOffset;
    if (earlier < guess && wallClockMs(new Date(earlier), timeZone) === wall)
      return new Date(earlier);
    return new Date(guess);
  }
  const candidate = wall - offset2;
  if (wallClockMs(new Date(candidate), timeZone) === wall) return new Date(candidate);
  // Jam tidak ada: pakai offset sebelum lompatan, sehingga hasilnya bergeser maju.
  return new Date(wall - Math.min(offset1, offset2));
}

/** Hari lokal dan menit sejak tengah malam lokal untuk sebuah instan. */
export function localTimeOf(instant: Date, timeZone: string): { day: LocalDay; minutes: number } {
  const wall = wallClockMs(instant, timeZone);
  const day = msToDay(wall);
  return { day, minutes: Math.floor((wall - dayMs(day)) / MINUTE) };
}

export function addDays(day: LocalDay, days: number): LocalDay {
  return msToDay(dayMs(day) + days * DAY);
}

/** 0 = Minggu … 6 = Sabtu. */
export function dayOfWeek(day: LocalDay): number {
  return new Date(dayMs(day)).getUTCDay();
}

/** Jumlah hari dari `from` ke `to` (negatif jika `to` lebih awal). */
export function daysBetween(from: LocalDay, to: LocalDay): number {
  return Math.round((dayMs(to) - dayMs(from)) / DAY);
}

/** Tengah malam UTC dari sebuah hari lokal, dipakai sebagai tanggal "mengambang" untuk rrule. */
export function dayToFloatingDate(day: LocalDay): Date {
  return new Date(dayMs(day));
}

export function floatingDateToDay(date: Date): LocalDay {
  return msToDay(date.getTime());
}
