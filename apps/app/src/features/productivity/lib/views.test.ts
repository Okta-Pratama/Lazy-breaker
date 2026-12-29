import { describe, expect, it } from 'vitest';
import { focusViewOf, teamViewOf } from './views';

const view = (query: string) => focusViewOf(new URLSearchParams(query));

describe('tab Produktif dari alamat', () => {
  it('tanpa keterangan membuka Jadwal', () => {
    expect(view('')).toBe('schedule');
    expect(view('view=tidak-ada')).toBe('schedule');
  });

  it('alamat tab yang lama sampai di tempat barunya (About #166, #243)', () => {
    expect(view('view=whiteboards')).toBe('books');
    expect(view('view=log')).toBe('boards');
  });

  it('ajakan mulai fokus dari layar blokir membuka timer, apa pun tabnya', () => {
    expect(view('start=25')).toBe('boards');
    expect(view('view=books&start=25')).toBe('boards');
  });
});

describe('tab halaman tim dari alamat', () => {
  it('tanpa keterangan membuka Tugas', () => {
    expect(teamViewOf(new URLSearchParams(''))).toBe('boards');
    expect(teamViewOf(new URLSearchParams('view=schedule'))).toBe('boards');
    expect(teamViewOf(new URLSearchParams('view=meetings'))).toBe('meetings');
    expect(teamViewOf(new URLSearchParams('view=money'))).toBe('money');
    // Alamat lama tab Anggota: panelnya terbuka di atas tugas.
    expect(teamViewOf(new URLSearchParams('view=people'))).toBe('boards');
  });
});
