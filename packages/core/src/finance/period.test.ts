import { describe, expect, it } from 'vitest';
import {
  daysLeftInPeriod,
  paydayIn,
  periodOf,
  previousPeriodStart,
  salaryPeriodStart,
} from './period';

describe('periode gajian', () => {
  it('tanggal gajian 25: 25 Nov – 24 Des', () => {
    expect(periodOf('2026-12-14', 25)).toEqual({
      start: '2026-11-25',
      end: '2026-12-24',
      next: '2026-12-25',
    });
    expect(periodOf('2026-12-25', 25)).toEqual({
      start: '2026-12-25',
      end: '2027-01-24',
      next: '2027-01-25',
    });
    expect(periodOf('2026-11-25', 25).start).toBe('2026-11-25');
  });

  it('tanggal gajian 31 di bulan pendek memakai hari terakhir', () => {
    expect(paydayIn(2027, 2, 31)).toBe('2027-02-28');
    expect(paydayIn(2028, 2, 30)).toBe('2028-02-29');
    expect(periodOf('2027-03-01', 31)).toEqual({
      start: '2027-02-28',
      end: '2027-03-30',
      next: '2027-03-31',
    });
    expect(periodOf('2027-02-27', 31).start).toBe('2027-01-31');
  });

  it('tanggal gajian 1: satu bulan kalender', () => {
    expect(periodOf('2026-12-14', 1)).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      next: '2027-01-01',
    });
  });

  it('pergantian tahun', () => {
    expect(periodOf('2027-01-10', 25).start).toBe('2026-12-25');
    expect(previousPeriodStart('2027-01-25', 25)).toBe('2026-12-25');
    expect(previousPeriodStart('2027-03-31', 31)).toBe('2027-02-28');
  });

  it('hari tersisa termasuk hari ini', () => {
    expect(daysLeftInPeriod('2026-12-24', 25)).toBe(1);
    expect(daysLeftInPeriod('2026-12-14', 25)).toBe(11);
  });

  it('tanggal gajian di luar 1–31 ditolak', () => {
    expect(() => periodOf('2026-12-14', 0)).toThrow(RangeError);
    expect(() => periodOf('2026-12-14', 32)).toThrow(RangeError);
  });
});

describe('salaryPeriodStart (gaji yang datang lebih awal)', () => {
  it('gaji ≤ 7 hari sebelum gajian dihitung untuk periode berikutnya', () => {
    expect(salaryPeriodStart('2026-12-23', 25)).toBe('2026-12-25');
    expect(salaryPeriodStart('2026-12-18', 25)).toBe('2026-12-25');
  });
  it('gaji lebih awal dari itu, tepat waktu, atau telat tetap periode tanggalnya', () => {
    expect(salaryPeriodStart('2026-12-17', 25)).toBe('2026-11-25');
    expect(salaryPeriodStart('2026-12-25', 25)).toBe('2026-12-25');
    expect(salaryPeriodStart('2026-12-28', 25)).toBe('2026-12-25');
  });
});
