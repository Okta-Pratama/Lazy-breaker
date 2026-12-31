import type { RowOf } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import { belongsTo, savedSeconds } from './tracking';

const NOW = new Date('2026-12-30T14:00:00Z');
const plan = { title: 'Belajar Kalkulus', start: new Date('2026-12-30T13:00:00Z') };
const session = (over: Partial<RowOf<'activity_sessions'>>) =>
  ({
    card_id: null,
    note: 'Belajar Kalkulus',
    started_at: '2026-12-30T13:05:00Z',
    ended_at: '2026-12-30T13:35:00Z',
    active_seconds: 1800,
    paused_seconds: 0,
    ...over,
  }) as RowOf<'activity_sessions'>;

describe('catatan waktu sebuah jadwal', () => {
  it('cocok bila namanya sama dan mulainya di sekitar jamnya', () => {
    expect(belongsTo(session({}), plan)).toBe(true);
    expect(belongsTo(session({ started_at: '2026-12-30T12:40:00Z' }), plan)).toBe(true);
  });

  it('bukan milik jadwal ini: hari lain, nama lain, atau catatan sebuah tugas', () => {
    expect(belongsTo(session({ started_at: '2026-12-29T13:05:00Z' }), plan)).toBe(false);
    expect(belongsTo(session({ note: 'Bab 2' }), plan)).toBe(false);
    expect(belongsTo(session({ card_id: 'x' }), plan)).toBe(false);
  });

  it('yang masih berjalan tidak ikut dijumlah, supaya tidak dihitung dua kali', () => {
    const rows = [session({}), session({ active_seconds: 600 }), session({ ended_at: null })];
    expect(savedSeconds(rows, NOW, (s) => belongsTo(s, plan))).toBe(2400);
  });
});
