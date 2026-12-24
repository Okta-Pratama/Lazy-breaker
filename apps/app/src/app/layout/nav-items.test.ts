import { describe, expect, it } from 'vitest';
import { findActiveNavKey, navItems } from './nav-items';

describe('item navigasi aktif', () => {
  it('memilih path terpanjang yang cocok', () => {
    expect(findActiveNavKey('/')).toBe('today');
    expect(findActiveNavKey('/focus/boards/1')).toBe('focus');
    expect(findActiveNavKey('/focus/stats')).toBe('stats');
  });

  it('AI Coach menyorot Perkembangan (About #168)', () => {
    expect(findActiveNavKey('/coach')).toBe('stats');
    expect(navItems.map((i) => i.key)).not.toContain('coach');
    expect(findActiveNavKey('/tidak-ada')).toBeUndefined();
  });

  it('papan tulis, ruang tim, dan undangan menyorot Produktif (About #166)', () => {
    expect(findActiveNavKey('/workspace/abc')).toBe('focus');
    expect(findActiveNavKey('/spaces/abc/tracking')).toBe('focus');
    expect(findActiveNavKey('/invite/abc')).toBe('focus');
    expect(navItems.map((i) => i.key)).not.toContain('workspace');
    expect(navItems.map((i) => i.key)).not.toContain('spaces');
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
