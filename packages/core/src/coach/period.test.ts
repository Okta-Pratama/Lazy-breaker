import { describe, expect, it } from 'vitest';
import { coachPeriod, isCoachDue, nextCoachReport } from './period';
import { settingsWith, WIB, wib } from './test-helpers';

// 7–13 Desember 2026 = Senin–Minggu.
describe('coachPeriod', () => {
  it('Kamis sampai Minggu: minggu yang sedang berjalan', () => {
    const p = coachPeriod(wib('2026-12-10', '10:00'), WIB);
    expect(p).toMatchObject({ start: '2026-12-07', end: '2026-12-13', today: '2026-12-10' });
    expect(p.days).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10']);
    expect(coachPeriod(wib('2026-12-13', '19:00'), WIB).days).toHaveLength(7);
  });

  it('Senin sampai Rabu: minggu sebelumnya, tujuh hari penuh', () => {
    for (const day of ['2026-12-14', '2026-12-15', '2026-12-16']) {
      const p = coachPeriod(wib(day, '08:00'), WIB);
      expect(p).toMatchObject({ start: '2026-12-07', end: '2026-12-13', today: day });
      expect(p.days).toHaveLength(7);
      expect(p.days.at(-1)).toBe('2026-12-13');
    }
  });

  it('dini hari masih ikut hari kemarin', () => {
    // Senin 02:00 sebelum batas hari 04:00 = masih Minggu, tujuh hari.
    const p = coachPeriod(wib('2026-12-14', '02:00'), WIB);
    expect(p).toMatchObject({ start: '2026-12-07', today: '2026-12-13' });
    expect(p.days).toHaveLength(7);
  });
});

describe('isCoachDue (cron per jam)', () => {
  const on = settingsWith({ coach: { enabled: true, weeklyDay: 7, weeklyTime: '19:00' } }).coach;
  it('hanya saat aktif, belum ada laporan, dan hari/jam pilihan sudah lewat', () => {
    expect(isCoachDue(on, wib('2026-12-13', '18:59'), WIB, false)).toBe(false);
    expect(isCoachDue(on, wib('2026-12-13', '19:00'), WIB, false)).toBe(true);
    expect(isCoachDue(on, wib('2026-12-13', '19:00'), WIB, true)).toBe(false);
    expect(isCoachDue({ ...on, enabled: false }, wib('2026-12-13', '20:00'), WIB, false)).toBe(
      false,
    );
    expect(isCoachDue(on, wib('2026-12-12', '23:00'), WIB, false)).toBe(false); // Sabtu
    // Senin 01:00 masih hari produktif Minggu: jam pilihan dianggap lewat.
    expect(isCoachDue(on, wib('2026-12-14', '01:00'), WIB, false)).toBe(true);
  });

  it('jam pilihannya terlewat (mis. servernya mati) tetap dibuat selama masih minggu yang sama', () => {
    const friday = { ...on, weeklyDay: 5 };
    expect(isCoachDue(friday, wib('2026-12-12', '08:00'), WIB, false)).toBe(true); // Sabtu
    expect(isCoachDue(friday, wib('2026-12-10', '23:00'), WIB, false)).toBe(false); // Kamis
    // Senin melaporkan minggu sebelumnya, yang gilirannya sudah lewat: jangan mengejutkan.
    expect(isCoachDue(friday, wib('2026-12-14', '08:00'), WIB, false)).toBe(false);
  });

  it('memilih Senin: laporannya tentang minggu sebelumnya, dan Kamis tidak dibuat lagi', () => {
    const monday = { ...on, weeklyDay: 1, weeklyTime: '07:00' };
    expect(isCoachDue(monday, wib('2026-12-14', '06:59'), WIB, false)).toBe(false);
    expect(isCoachDue(monday, wib('2026-12-14', '07:00'), WIB, false)).toBe(true);
    expect(isCoachDue(monday, wib('2026-12-16', '08:00'), WIB, false)).toBe(true); // Rabu, menyusul
    expect(isCoachDue(monday, wib('2026-12-17', '08:00'), WIB, false)).toBe(false); // Kamis
  });
});

describe('nextCoachReport', () => {
  const on = settingsWith({ coach: { enabled: true, weeklyDay: 7, weeklyTime: '19:00' } }).coach;
  const next = (settings: typeof on, now: Date, reports: string[] = []) =>
    nextCoachReport(settings, now, WIB, reports);

  it('hari pilihan yang terdekat, dan minggu depannya bila jamnya sudah lewat', () => {
    expect(next(on, wib('2026-12-10', '10:00'))).toBe('2026-12-13');
    expect(next(on, wib('2026-12-13', '18:00'))).toBe('2026-12-13');
    expect(next(on, wib('2026-12-13', '19:30'))).toBe('2026-12-20');
  });

  it('melompati minggu yang laporannya sudah dibuat lebih awal', () => {
    expect(next(on, wib('2026-12-10', '10:00'), ['2026-12-07'])).toBe('2026-12-20');
    // Senin: yang ada baru laporan minggu lalu, jadi Minggu ini tetap jalan.
    expect(next(on, wib('2026-12-14', '08:00'), ['2026-12-07'])).toBe('2026-12-20');
    const monday = { ...on, weeklyDay: 1 };
    expect(next(monday, wib('2026-12-12', '08:00'), ['2026-12-07'])).toBe('2026-12-21');
  });
});
