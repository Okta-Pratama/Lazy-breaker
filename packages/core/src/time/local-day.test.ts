import { describe, expect, it } from 'vitest';
import { isValidTimeZone, toLocalDay } from './local-day';

describe('toLocalDay', () => {
  it('memberi tanggal WIB yang benar tepat sebelum dan sesudah tengah malam lokal', () => {
    expect(toLocalDay('2026-12-01T16:59:59Z', 'Asia/Jakarta')).toBe('2026-12-01');
    expect(toLocalDay('2026-12-01T17:00:00Z', 'Asia/Jakarta')).toBe('2026-12-02');
  });

  it('memberi tanggal WITA yang benar di sekitar tengah malam lokal', () => {
    expect(toLocalDay('2026-12-01T15:30:00Z', 'Asia/Makassar')).toBe('2026-12-01');
    expect(toLocalDay('2026-12-01T16:00:00Z', 'Asia/Makassar')).toBe('2026-12-02');
  });

  it('memberi tanggal WIT yang benar', () => {
    expect(toLocalDay('2026-12-01T15:00:00Z', 'Asia/Jayapura')).toBe('2026-12-02');
  });

  it('mengikuti pergantian DST', () => {
    expect(toLocalDay('2026-03-08T04:59:00Z', 'America/New_York')).toBe('2026-03-07');
    expect(toLocalDay('2026-03-08T05:00:00Z', 'America/New_York')).toBe('2026-03-08');
  });

  it('memberi hasil yang sama untuk objek Date dan string ISO-nya', () => {
    const iso = '2026-12-01T17:00:00Z';
    expect(toLocalDay(new Date(iso), 'Asia/Jakarta')).toBe(toLocalDay(iso, 'Asia/Jakarta'));
  });

  it('melempar RangeError untuk instan yang tidak valid', () => {
    expect(() => toLocalDay('bukan-tanggal', 'UTC')).toThrow(RangeError);
    expect(() => toLocalDay(new Date(Number.NaN), 'UTC')).toThrow(RangeError);
  });

  it('melempar RangeError untuk zona waktu yang tidak valid', () => {
    expect(() => toLocalDay('2026-12-01T00:00:00Z', 'Mars/Base')).toThrow(RangeError);
  });
});

describe('isValidTimeZone', () => {
  it('mengenali zona IANA yang valid dan menolak yang tidak valid', () => {
    expect(isValidTimeZone('Asia/Jakarta')).toBe(true);
    expect(isValidTimeZone('Mars/Base')).toBe(false);
  });
});
