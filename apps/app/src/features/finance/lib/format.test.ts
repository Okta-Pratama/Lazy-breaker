import { describe, expect, it } from 'vitest';
import { formatPercent, formatRupiah, parsePercent, parseRupiah } from './format';

describe('format rupiah', () => {
  it('format & parse', () => {
    expect(formatRupiah(8_000_000)).toBe('Rp8.000.000');
    expect(formatRupiah(-120_000)).toBe('\u2212Rp120.000');
    expect(parseRupiah('Rp1.500.000')).toBe(1_500_000);
    expect(parseRupiah('abc')).toBeNull();
    expect(formatPercent(5000)).toBe('50%');
    expect(formatPercent(1250)).toBe('12,5%');
    expect(parsePercent('12,5')).toBe(1250);
    expect(parsePercent('')).toBeNull();
  });
});
