import { CalculationParameters, Coordinates, Madhab, PrayerTimes, Rounding } from 'adhan';
import type { PrayerName, ScheduleSettings } from '../schemas';
import { addDays, toLocalDay, type LocalDay } from '../time';
import type { Occurrence, Range } from './occurrences';

export type PrayerSettings = ScheduleSettings['prayer'];

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export type DayPrayerTimes = Record<PrayerName | 'syuruq', Date>;

export const PRAYER_ORDER: readonly PrayerName[] = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];

const PRAYER_TITLES: Record<PrayerName, string> = {
  subuh: 'Subuh',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
};

const MINUTE = 60_000;

/**
 * Waktu sholat satu hari lokal dengan parameter Kemenag RI (03 §4): Subuh 20°, Isya 18°,
 * Ashar Syafi'i, ihtiyat ditambahkan ke tiap waktu (dikurangkan dari terbit), dibulatkan ke atas
 * seperti jadwal resmi. Hasilnya instan UTC.
 */
export function prayerTimesForDay(
  day: LocalDay,
  loc: GeoPoint,
  settings: PrayerSettings,
): DayPrayerTimes {
  const params = new CalculationParameters('Other', 20, 18);
  params.madhab = Madhab.Shafi;
  params.rounding = Rounding.Up;
  const ihtiyat = settings.ihtiyatMinutes;
  const adj = settings.adjustments;
  params.adjustments = {
    fajr: ihtiyat + adj.subuh,
    sunrise: -ihtiyat,
    dhuhr: ihtiyat + adj.dzuhur,
    asr: ihtiyat + adj.ashar,
    maghrib: ihtiyat + adj.maghrib,
    isha: ihtiyat + adj.isya,
  };
  // adhan membaca tahun/bulan/tanggal dari komponen lokal Date; membangunnya dari komponen
  // membuat hasilnya tidak bergantung pada zona waktu perangkat yang menjalankan kode.
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  const t = new PrayerTimes(
    new Coordinates(loc.latitude, loc.longitude),
    new Date(y, m - 1, d),
    params,
  );
  return {
    subuh: t.fajr,
    syuruq: t.sunrise,
    dzuhur: t.dhuhr,
    ashar: t.asr,
    maghrib: t.maghrib,
    isya: t.isha,
  };
}

function windowEnd(name: PrayerName, today: DayPrayerTimes, tomorrow: () => DayPrayerTimes): Date {
  switch (name) {
    case 'subuh':
      return today.syuruq;
    case 'dzuhur':
      return today.ashar;
    case 'ashar':
      return today.maghrib;
    case 'maghrib':
      return today.isya;
    case 'isya':
      return tomorrow().subuh;
  }
}

/** Kejadian sholat (virtual, tidak disimpan) yang beririsan dengan `range`. */
export function computePrayerOccurrences(
  range: Range,
  loc: GeoPoint,
  settings: PrayerSettings,
  timeZone: string,
): Occurrence[] {
  if (!settings.enabled) return [];
  const enabled = new Set(settings.enabledPrayers);
  const result: Occurrence[] = [];
  const lastDay = toLocalDay(range.end, timeZone);
  // Mulai sehari sebelumnya karena jendela Isya kemarin bisa masuk ke rentang.
  for (
    let day = addDays(toLocalDay(range.start, timeZone), -1);
    day <= lastDay;
    day = addDays(day, 1)
  ) {
    const today = prayerTimesForDay(day, loc, settings);
    const tomorrow = () => prayerTimesForDay(addDays(day, 1), loc, settings);
    for (const name of PRAYER_ORDER) {
      if (!enabled.has(name)) continue;
      const start = today[name];
      result.push({
        key: `prayer:${name}:${day}`,
        prayer: name,
        kind: 'prayer',
        title: PRAYER_TITLES[name],
        date: day,
        start,
        end: new Date(start.getTime() + settings.durationMinutes * MINUTE),
        priority: 3,
        guardMode: settings.guardMode,
        category: 'sholat',
        reminderOffsets: settings.reminderOffsets,
        window: { start, end: windowEnd(name, today, tomorrow) },
      });
    }
  }
  return result.filter((o) => o.end > range.start && o.start < range.end);
}

/**
 * Celah kosong di dalam jendela sholat yang cukup panjang untuk menunaikannya (03 §4).
 * Sholat dianggap bentrok hanya jika hasilnya kosong. Kejadian sholat lain diabaikan.
 */
export function findPrayerGaps(prayer: Occurrence, busy: readonly Occurrence[]): Range[] {
  const window = prayer.window;
  if (!window) return [];
  const need = prayer.end.getTime() - prayer.start.getTime();
  const blocks = busy
    .filter((o) => o.kind !== 'prayer' && o.end > window.start && o.start < window.end)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const gaps: Range[] = [];
  let cursor = window.start.getTime();
  for (const b of blocks) {
    if (b.start.getTime() - cursor >= need) gaps.push({ start: new Date(cursor), end: b.start });
    cursor = Math.max(cursor, b.end.getTime());
  }
  if (window.end.getTime() - cursor >= need)
    gaps.push({ start: new Date(cursor), end: window.end });
  return gaps;
}
