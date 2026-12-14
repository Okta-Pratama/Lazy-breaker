import { describe, expect, it } from 'vitest';
import { findActiveNavKey, findMobileActiveKey, navItems } from './nav-items';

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

  it('bottom nav sejak Fase 5D: Hari Ini · Jadwal · Produktif · Keuangan (+ Lainnya); Buku di Lainnya', () => {
    expect(navItems.filter((i) => i.mobile === 'primary').map((i) => i.key)).toEqual([
      'today',
      'schedule',
      'focus',
      'finance',
    ]);
    expect(navItems.find((i) => i.key === 'books')?.mobile).toBe('more');
    expect(findActiveNavKey('/finance/expense/new')).toBe('finance');
  });
});
