import { describe, expect, it } from 'vitest';
import { coachPeriod, isCoachDue } from './period';
import { settingsWith, WIB, wib } from './test-helpers';

describe('coachPeriod', () => {
  it('minggu Senin–Minggu dari hari produktif; dini hari masih ikut hari kemarin', () => {
    const p = coachPeriod(wib('2026-12-09', '10:00'), WIB); // Rabu
    expect(p).toMatchObject({ start: '2026-12-07', end: '2026-12-13', today: '2026-12-09' });
    expect(p.days).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
    // Senin 02:00 sebelum batas hari 04:00 = masih Minggu minggu lalu.
    expect(coachPeriod(wib('2026-12-14', '02:00'), WIB)).toMatchObject({
      start: '2026-12-07',
      today: '2026-12-13',
    });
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
  it('hari pilihan sudah lewat di minggu itu (mis. HP mati saat jamnya) tetap dibuat', () => {
    const wed = { ...on, weeklyDay: 3 };
    expect(isCoachDue(wed, wib('2026-12-10', '08:00'), WIB, false)).toBe(true); // Kamis
    expect(isCoachDue(wed, wib('2026-12-08', '23:00'), WIB, false)).toBe(false); // Selasa
  });
});
