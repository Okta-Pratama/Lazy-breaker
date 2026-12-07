import { describe, expect, it } from 'vitest';
import { findActiveNavKey, findMobileActiveKey } from './nav-items';

describe('item navigasi aktif', () => {
  it('memilih path terpanjang yang cocok', () => {
    expect(findActiveNavKey('/')).toBe('today');
    expect(findActiveNavKey('/focus/boards/1')).toBe('focus');
    expect(findActiveNavKey('/focus/stats')).toBe('stats');
  });

  it('di HP, Statistik menyorot Produktif; menu "Lainnya" lain tetap dirinya', () => {
    expect(findMobileActiveKey('/focus/stats')).toBe('focus');
    expect(findMobileActiveKey('/workspace/abc')).toBe('workspace');
    expect(findMobileActiveKey('/tidak-ada')).toBeUndefined();
  });
});
