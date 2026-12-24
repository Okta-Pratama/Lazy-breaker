import { describe, expect, it } from 'vitest';
import { focusViewOf, focusViews } from './views';

const view = (query: string, team = false) => focusViewOf(new URLSearchParams(query), team);

describe('tab Produktif dari alamat', () => {
  it('tanpa keterangan membuka Jadwal', () => {
    expect(view('')).toBe('schedule');
    expect(view('view=tidak-ada')).toBe('schedule');
  });

  it('alamat papan tulis yang lama sampai di Buku (About #166)', () => {
    expect(view('view=whiteboards')).toBe('books');
  });

  it('ajakan mulai fokus dari layar blokir membuka Fokus, apa pun tabnya', () => {
    expect(view('start=25')).toBe('log');
    expect(view('view=boards&start=25')).toBe('log');
  });

  it('tab Tim hanya ada di ruang tim', () => {
    expect(view('view=team', true)).toBe('team');
    expect(view('view=team')).toBe('schedule');
    expect(focusViews(false)).toEqual(['schedule', 'log', 'boards', 'books']);
  });
});
