import { describe, expect, it } from 'vitest';
import {
  addDays,
  dayOfWeek,
  daysBetween,
  localTimeOf,
  parseClock,
  timeZoneOffsetMinutes,
  zonedDateTimeToInstant,
} from './zoned';

describe('zonedDateTimeToInstant', () => {
  it('WIB (UTC+7) dan WITA (UTC+8)', () => {
    expect(zonedDateTimeToInstant('2026-12-07', '08:00', 'Asia/Jakarta').toISOString()).toBe(
      '2026-12-07T01:00:00.000Z',
    );
    expect(zonedDateTimeToInstant('2026-12-07', '08:00:30', 'Asia/Makassar').toISOString()).toBe(
      '2026-12-07T00:00:30.000Z',
    );
  });

  it('jam lokal pagi buta tetap di tanggal lokal yang benar', () => {
    expect(zonedDateTimeToInstant('2026-12-07', '05:30', 'Asia/Jakarta').toISOString()).toBe(
      '2026-12-06T22:30:00.000Z',
    );
  });

  it('zona ber-DST: jam yang tidak ada digeser maju, jam ganda memakai yang pertama', () => {
    // 8 Mar 2026 02:30 tidak ada di New York (lompat 02:00 → 03:00).
    expect(zonedDateTimeToInstant('2026-03-08', '02:30', 'America/New_York').toISOString()).toBe(
      '2026-03-08T07:30:00.000Z',
    );
    // 1 Nov 2026 01:30 terjadi dua kali; pilih yang pertama (EDT, UTC-4).
    expect(zonedDateTimeToInstant('2026-11-01', '01:30', 'America/New_York').toISOString()).toBe(
      '2026-11-01T05:30:00.000Z',
    );
  });
});

describe('util hari lokal', () => {
  it('addDays melewati akhir bulan, tahun, dan kabisat', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('dayOfWeek: 0 = Minggu', () => {
    expect(dayOfWeek('2026-12-06')).toBe(0);
    expect(dayOfWeek('2026-12-07')).toBe(1);
  });

  it('daysBetween', () => {
    expect(daysBetween('2026-12-01', '2026-12-31')).toBe(30);
    expect(daysBetween('2026-12-31', '2026-12-01')).toBe(-30);
  });

  it('localTimeOf dan timeZoneOffsetMinutes', () => {
    const instant = new Date('2026-12-06T22:30:00Z');
    expect(localTimeOf(instant, 'Asia/Jakarta')).toEqual({ day: '2026-12-07', minutes: 330 });
    expect(timeZoneOffsetMinutes(instant, 'Asia/Jayapura')).toBe(540);
  });

  it('parseClock menerima HH:MM dan HH:MM:SS, menolak yang lain', () => {
    expect(parseClock('07:05')).toBe(425);
    expect(parseClock('23:59:59')).toBe(1439);
    expect(() => parseClock('24:00')).toThrow(RangeError);
    expect(() => parseClock('7:5')).toThrow(RangeError);
  });
});
