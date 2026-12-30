import { describe, expect, it } from 'vitest';
import { clockText, leftToday, measureFrom } from './day-line';

describe('leftToday', () => {
  it('menghitung sisa hari menurut jam dinding pengunjung', () => {
    const now = new Date('2026-12-24T13:14:40Z');
    expect(leftToday(now, 'Asia/Jakarta')).toEqual({ minutes: 20 * 60 + 14, left: 225 });
    expect(leftToday(now, 'Asia/Jayapura')).toEqual({ minutes: 22 * 60 + 14, left: 105 });
  });

  it('tepat tengah malam sisa harinya masih penuh', () => {
    expect(leftToday(new Date('2026-12-23T17:00:00Z'), 'Asia/Jakarta')).toEqual({
      minutes: 0,
      left: 1440,
    });
  });
});

describe('clockText', () => {
  it('mengikuti cara menulis jam tiap bahasa', () => {
    expect(clockText(870, 'id')).toBe('14.30');
    expect(clockText(870, 'en')).toBe('14:30');
    expect(clockText(5, 'id')).toBe('00.05');
  });

  it('ujung hari tidak melompat ke 00.00', () => {
    expect(clockText(1440, 'id')).toBe('23.59');
  });
});

describe('measureFrom', () => {
  const now = 16 * 60 + 26;

  it('membaca garis terdekat dan jaraknya dari sekarang', () => {
    expect(measureFrom(19 * 60 + 32, now)).toEqual({ at: 19 * 60 + 30, away: 184 });
    expect(measureFrom(14 * 60 + 8, now)).toEqual({ at: 14 * 60 + 10, away: -136 });
  });

  it('di atas jarumnya sendiri jaraknya nol, bukan sisa pembulatan', () => {
    expect(measureFrom(now + 2, now)).toEqual({ at: now, away: 0 });
  });

  it('tidak keluar dari hari', () => {
    expect(measureFrom(1439, now)).toEqual({ at: 1440, away: 454 });
    expect(measureFrom(-3, now)).toEqual({ at: 0, away: -now });
  });
});
