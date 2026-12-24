import { describe, expect, it } from 'vitest';
import { dayRuler, placeNames, type RulerBlock } from './day-ruler';

const TZ = 'Asia/Jakarta';
const wib = (day: string, clock: string) => new Date(`${day}T${clock}:00+07:00`);
const block = (from: string, to: string, kind = 'routine'): RulerBlock => ({
  kind,
  start: wib('2026-12-24', from),
  end: wib('2026-12-24', to),
});
const sleep: RulerBlock = {
  kind: 'sleep',
  start: wib('2026-12-24', '22:30'),
  end: wib('2026-12-25', '05:30'),
};
const day = [block('10:00', '12:30'), block('13:00', '17:00'), block('19:30', '21:00'), sleep];

function ruler(overrides: Partial<Parameters<typeof dayRuler>[0]> = {}) {
  return dayRuler({
    day: '2026-12-24',
    dayStart: '04:00',
    timeZone: TZ,
    now: wib('2026-12-24', '19:59'),
    blocks: day,
    stepMinutes: 30,
    labelEveryHours: 4,
    ...overrides,
  });
}

const stateAt = (r: ReturnType<typeof dayRuler>, clock: string, date = '2026-12-24') =>
  r.ticks.find((x) => x.at.getTime() === wib(date, clock).getTime())?.state;

describe('dayRuler', () => {
  it('membentang dari awal hari sampai tengah malam, satu garis tiap 30 menit', () => {
    const r = ruler();
    expect(r.start).toEqual(wib('2026-12-24', '04:00'));
    expect(r.end).toEqual(wib('2026-12-25', '00:00'));
    expect(r.ticks).toHaveLength(41);
    expect(r.ticks.map((x) => x.hour).filter((h) => h !== null)).toEqual([4, 8, 12, 16, 20, 24]);
  });

  it('menandai yang sudah lewat, yang berjalan, dan yang berikutnya', () => {
    const r = ruler();
    expect(stateAt(r, '09:30')).toBe('empty');
    expect(stateAt(r, '10:00')).toBe('past');
    expect(stateAt(r, '12:00')).toBe('past');
    expect(stateAt(r, '12:30')).toBe('empty');
    expect(stateAt(r, '19:30')).toBe('current');
    expect(stateAt(r, '20:30')).toBe('current');
    expect(stateAt(r, '21:00')).toBe('empty');
    expect(stateAt(r, '22:30')).toBe('next');
    expect(r.ticks.at(-1)?.state).toBe('next');
  });

  it('jarum berada di posisi jam sekarang', () => {
    // 19.59 = 15 jam 59 menit dari 20 jam.
    expect(ruler().now).toBeCloseTo((15 * 60 + 59) / (20 * 60), 5);
  });

  it('kegiatan pendek di antara dua garis tetap terlihat', () => {
    const r = ruler({ blocks: [block('07:35', '07:50')] });
    expect(stateAt(r, '07:30')).toBe('past');
    expect(r.ticks.filter((x) => x.state !== 'empty')).toHaveLength(1);
  });

  it('dua kegiatan di garis yang sama: yang berjalan menang, lalu yang berikutnya', () => {
    const now = wib('2026-12-24', '07:20');
    const r = ruler({
      now,
      blocks: [block('07:00', '07:15'), block('07:15', '07:30'), block('08:00', '08:10')],
    });
    expect(stateAt(r, '07:00')).toBe('current');
    const later = ruler({
      now: wib('2026-12-24', '07:16'),
      blocks: [block('07:00', '07:10'), block('07:20', '07:30')],
    });
    expect(stateAt(later, '07:00')).toBe('next');
  });

  it('setelah tengah malam garis diperpanjang sampai awal hari berikutnya', () => {
    const r = ruler({ now: wib('2026-12-25', '01:30') });
    expect(r.end).toEqual(wib('2026-12-25', '04:00'));
    expect(r.ticks).toHaveLength(49);
    expect(r.ticks.map((x) => x.hour).filter((h) => h !== null)).toEqual([4, 8, 12, 16, 20, 24, 4]);
    expect(r.now).toBeCloseTo(21.5 / 24, 5);
  });

  it('kegiatan (bukan tidur) yang lewat tengah malam ikut memperpanjang garis', () => {
    const party: RulerBlock = {
      kind: 'once',
      start: wib('2026-12-24', '23:00'),
      end: wib('2026-12-25', '01:00'),
    };
    expect(ruler({ blocks: [party] }).end).toEqual(wib('2026-12-25', '04:00'));
    expect(ruler({ blocks: [sleep] }).end).toEqual(wib('2026-12-25', '00:00'));
  });

  it('awal hari tengah malam: label 0 di kiri dan 24 di kanan', () => {
    const r = ruler({ dayStart: '00:00', labelEveryHours: 6 });
    expect(r.ticks.map((x) => x.hour).filter((h) => h !== null)).toEqual([0, 6, 12, 18, 24]);
  });

  it('memakai zona waktu pengguna', () => {
    const r = ruler({ timeZone: 'Asia/Makassar' });
    // 04.00 WITA = 03.00 WIB.
    expect(r.start).toEqual(wib('2026-12-24', '03:00'));
  });
});

describe('placeNames', () => {
  const range = { start: wib('2026-12-24', '04:00'), end: wib('2026-12-25', '00:00') };
  const item = (key: string, from: string, to: string, weight = 0) => ({
    key,
    weight,
    ...block(from, to),
  });

  it('nama ditaruh di bawah awal kegiatannya, selebar jarak ke nama berikutnya', () => {
    const names = placeNames(range, [item('a', '10:00', '12:30'), item('b', '13:00', '17:00')], {
      width: 1000,
      minWidth: 72,
      maxWidth: 200,
      gap: 16,
    });
    expect(names).toEqual([
      { key: 'a', left: 300, width: 134 },
      { key: 'b', left: 450, width: 200 },
    ]);
  });

  it('yang tidak muat tidak ditulis; yang berbobot lebih besar didahulukan', () => {
    const names = placeNames(
      range,
      [
        item('mandi', '07:00', '07:15'),
        item('kuliah', '08:00', '09:40', 2),
        item('sarapan', '07:15', '07:35'),
      ],
      { width: 1000, minWidth: 72, maxWidth: 200, gap: 16 },
    );
    // Mandi berjarak 50 px dari Kuliah: tidak cukup untuk ditulis.
    expect(names.map((n) => n.key)).toEqual(['kuliah']);
  });

  it('di tepi kanan namanya digeser supaya tidak keluar garis', () => {
    const names = placeNames(range, [item('larut', '23:30', '23:59')], {
      width: 1000,
      minWidth: 72,
      maxWidth: 200,
      gap: 16,
    });
    expect(names).toEqual([{ key: 'larut', left: 928, width: 72 }]);
  });

  it('kegiatan di luar garis diabaikan', () => {
    const names = placeNames(range, [item('subuh', '03:00', '03:30')], {
      width: 1000,
      minWidth: 72,
      maxWidth: 200,
      gap: 16,
    });
    expect(names).toEqual([]);
  });
});
