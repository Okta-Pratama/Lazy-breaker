import { describe, expect, it } from 'vitest';
import { formatBytes, formatPercent } from './number-format';

const plain = (s: string) => s.replace(/\s/g, ' ');

describe('format angka reader', () => {
  it('persen mengikuti bahasa', () => {
    expect(plain(formatPercent(63, 'id'))).toBe('63%');
    expect(plain(formatPercent(12.5, 'id', 1))).toBe('12,5%');
    expect(plain(formatPercent(12.5, 'en', 1))).toBe('12.5%');
  });

  it('ukuran file memakai koma desimal di id', () => {
    expect(plain(formatBytes(2.5 * 1024 * 1024, 'id'))).toBe('2,5 MB');
    expect(plain(formatBytes(2.5 * 1024 * 1024, 'en'))).toBe('2.5 MB');
    expect(plain(formatBytes(300 * 1024, 'id'))).toBe('300 kB');
  });
});
