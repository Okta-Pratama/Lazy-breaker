import { describe, expect, it } from 'vitest';
import { activeTeamId, findActiveNavKey, navItems } from './nav-items';

describe('item navigasi aktif', () => {
  it('memilih path terpanjang yang cocok', () => {
    expect(findActiveNavKey('/')).toBe('today');
    expect(findActiveNavKey('/focus/boards/1')).toBe('focus');
    expect(findActiveNavKey('/focus/stats')).toBe('stats');
  });

  it('Saran mingguan menyorot Perkembangan (About #168)', () => {
    expect(findActiveNavKey('/coach')).toBe('stats');
    expect(navItems.map((i) => i.key)).not.toContain('coach');
    expect(findActiveNavKey('/tidak-ada')).toBeUndefined();
  });

  it('papan tulis menyorot Produktif; tim punya tempatnya sendiri (About #244)', () => {
    expect(findActiveNavKey('/workspace/abc')).toBe('focus');
    expect(findActiveNavKey('/spaces/abc/tracking')).toBeUndefined();
    expect(activeTeamId('/spaces/abc/tracking')).toBe('abc');
    expect(activeTeamId('/spaces')).toBe('');
    expect(activeTeamId('/invite/abc')).toBe('');
    expect(activeTeamId('/focus')).toBeNull();
    expect(navItems.map((i) => i.key)).not.toContain('workspace');
    expect(navItems.map((i) => i.key)).not.toContain('spaces');
  });

  it('jadwal dan buku menyorot Produktif, bukan menu sendiri (About #172)', () => {
    expect(findActiveNavKey('/schedule/new')).toBe('focus');
    expect(findActiveNavKey('/books/abc')).toBe('focus');
    expect(navItems.map((i) => i.key)).toEqual([
      'today',
      'assistant',
      'focus',
      'finance',
      'guard',
      'stats',
      'settings',
    ]);
  });

  it('menu bawah: Hari Ini, Produktif, Keuangan, Alarm, lalu Lainnya', () => {
    expect(navItems.filter((i) => i.mobile === 'primary').map((i) => i.key)).toEqual([
      'today',
      'focus',
      'finance',
      'guard',
    ]);
    expect(findActiveNavKey('/finance/expense/new')).toBe('finance');
  });
});
