import { describe, expect, it } from 'vitest';
import { scheduleSettingsSchema } from '../schemas';
import { computePrayerOccurrences, findPrayerGaps, prayerTimesForDay } from './prayer';
import { at, defined, makeEvent, wib } from './test-helpers';
import { expandOccurrences } from './occurrences';

const settings = scheduleSettingsSchema.parse({}).prayer;
const TZ = 'Asia/Jakarta';

function hhmm(d: Date): string {
  return d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
}
function minutesOf(clock: string): number {
  const [h = 0, m = 0] = clock.split(':').map(Number);
  return h * 60 + m;
}

/*
 * Angka acuan 6 Des 2026 (WIB). Sumber: api.myquran.com/v2/sholat/jadwal/{id}/2026/12/06
 * (id 1301 Kota Jakarta, 1638 Kota Surabaya, 1637 Kota Probolinggo), yang menyatakan datanya
 * dari Kemenag RI. Sumber SEKUNDER: situs bimasislam.kemenag.go.id hanya berupa formulir, jadi
 * belum dicocokkan langsung (lihat AllInThis/Condition.md). Koordinat: pusat kota.
 */
const REFERENCE = [
  {
    city: 'Jakarta',
    lat: -6.1754,
    lon: 106.8272,
    times: { subuh: '04:07', dzuhur: '11:47', ashar: '15:12', maghrib: '18:01', isya: '19:16' },
  },
  {
    city: 'Surabaya',
    lat: -7.2575,
    lon: 112.7521,
    times: { subuh: '03:41', dzuhur: '11:24', ashar: '14:49', maghrib: '17:39', isya: '18:55' },
  },
  {
    city: 'Probolinggo',
    lat: -7.7543,
    lon: 113.2159,
    times: { subuh: '03:39', dzuhur: '11:22', ashar: '14:47', maghrib: '17:38', isya: '18:53' },
  },
] as const;

describe('prayerTimesForDay (parameter Kemenag)', () => {
  for (const ref of REFERENCE) {
    it(`${ref.city}: semua waktu dalam ±2 menit dari jadwal acuan`, () => {
      const t = prayerTimesForDay(
        '2026-12-06',
        { latitude: ref.lat, longitude: ref.lon },
        settings,
      );
      for (const [name, clock] of Object.entries(ref.times)) {
        const diff = minutesOf(hhmm(t[name as keyof typeof ref.times])) - minutesOf(clock);
        expect(Math.abs(diff), `${ref.city} ${name}`).toBeLessThanOrEqual(2);
      }
    });
  }

  it('koreksi manual per waktu sholat ditambahkan', () => {
    const loc = { latitude: -6.1754, longitude: 106.8272 };
    const base = prayerTimesForDay('2026-12-06', loc, settings);
    const adjusted = prayerTimesForDay('2026-12-06', loc, {
      ...settings,
      adjustments: { ...settings.adjustments, maghrib: 3 },
    });
    expect(adjusted.maghrib.getTime() - base.maghrib.getTime()).toBe(3 * 60_000);
    expect(adjusted.isya.getTime()).toBe(base.isya.getTime());
  });
});

describe('computePrayerOccurrences', () => {
  const loc = { latitude: -6.1754, longitude: 106.8272 };

  it('lima sholat per hari dengan jendela [waktu, waktu berikutnya)', () => {
    const occ = computePrayerOccurrences(
      { start: wib('2026-12-06'), end: wib('2026-12-07') },
      loc,
      settings,
      TZ,
    );
    expect(occ.map((o) => o.prayer)).toEqual(['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']);
    const [subuh, dzuhur, ashar, maghrib, isya] = occ;
    expect(subuh).toMatchObject({
      kind: 'prayer',
      key: 'prayer:subuh:2026-12-06',
      priority: 3,
      guardMode: 'focus',
    });
    expect(defined(subuh).end.getTime() - defined(subuh).start.getTime()).toBe(15 * 60_000);
    // Subuh berakhir saat terbit, Dzuhur s.d. Ashar, Isya s.d. Subuh esok hari.
    expect(hhmm(defined(defined(subuh).window).end)).toBe('05:28');
    expect(defined(defined(dzuhur).window).end.getTime()).toBe(defined(ashar).start.getTime());
    expect(defined(defined(maghrib).window).end.getTime()).toBe(defined(isya).start.getTime());
    expect(toDayWib(defined(defined(isya).window).end)).toBe('2026-12-07');
  });

  it('hanya sholat aktif; pengaturan nonaktif → kosong', () => {
    const only = computePrayerOccurrences(
      { start: wib('2026-12-06'), end: wib('2026-12-07') },
      loc,
      { ...settings, enabledPrayers: ['maghrib'] },
      TZ,
    );
    expect(only.map((o) => o.prayer)).toEqual(['maghrib']);
    expect(
      computePrayerOccurrences(
        { start: wib('2026-12-06'), end: wib('2026-12-07') },
        loc,
        { ...settings, enabled: false },
        TZ,
      ),
    ).toEqual([]);
  });

  it('rentang beberapa hari, dipotong sesuai rentang', () => {
    const occ = computePrayerOccurrences(
      { start: wib('2026-12-06', '12:30'), end: wib('2026-12-08', '12:30') },
      loc,
      settings,
      TZ,
    );
    expect(at(occ, 0).key).toBe('prayer:ashar:2026-12-06');
    expect(at(occ, -1).key).toBe('prayer:dzuhur:2026-12-08');
    expect(occ).toHaveLength(10);
  });
});

function toDayWib(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: TZ });
}

describe('findPrayerGaps', () => {
  const loc = { latitude: -6.1754, longitude: 106.8272 };
  const [, dzuhur] = computePrayerOccurrences(
    { start: wib('2026-12-07'), end: wib('2026-12-08') },
    loc,
    settings,
    TZ,
  );

  function busy(start: string, end: string) {
    const minutes = minutesOf(end) - minutesOf(start);
    return at(
      expandOccurrences(
        [
          makeEvent({
            start_date: '2026-12-07',
            start_time: start,
            duration_minutes: minutes,
            priority: 3,
          }),
        ],
        [],
        {
          start: wib('2026-12-07'),
          end: wib('2026-12-08'),
        },
      ),
      0,
    );
  }

  it('tanpa kesibukan: seluruh jendela adalah satu celah', () => {
    expect(findPrayerGaps(defined(dzuhur), [])).toEqual([defined(dzuhur).window]);
  });

  it('kuliah menutup sebagian: celah sebelum & sesudah, yang < durasi dibuang', () => {
    // Dzuhur 7 Des ±11:47; kuliah 11:50–14:00 menyisakan < 15 menit di awal, celah 14:00–Ashar.
    const gaps = findPrayerGaps(defined(dzuhur), [busy('11:50', '14:00')]);
    expect(gaps).toHaveLength(1);
    expect(at(gaps, 0).start.getTime()).toBe(wib('2026-12-07', '14:00').getTime());
    expect(at(gaps, 0).end.getTime()).toBe(defined(defined(dzuhur).window).end.getTime());
  });

  it('seluruh jendela tertutup event wajib → tidak ada celah', () => {
    expect(
      findPrayerGaps(defined(dzuhur), [busy('11:00', '12:30'), busy('12:30', '16:00')]),
    ).toEqual([]);
  });
});
