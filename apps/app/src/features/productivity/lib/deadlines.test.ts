import type { RowOf } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import { teamDeadlines } from './deadlines';

const NOW = new Date('2026-12-25T03:00:00Z'); // 10.00 WIB
const card = (title: string, due_at: string | null, extra: Partial<RowOf<'cards'>> = {}) =>
  ({ title, due_at, board_id: 'b1', completed_at: null, ...extra }) as RowOf<'cards'>;
const boards = [
  { id: 'b1', is_archived: false },
  { id: 'arsip', is_archived: true },
] as RowOf<'boards'>[];
const run = (cards: RowOf<'cards'>[]) => {
  const { late, days } = teamDeadlines(cards, boards, NOW, 'Asia/Jakarta');
  return {
    late: late.map((c) => c.title),
    days: days.map((d) => [d.day, d.cards.map((c) => c.title)]),
  };
};

describe('tenggat tugas di Jadwal ruang tim', () => {
  it('dikelompokkan per hari lokal, urut waktu; yang lewat dipisah', () => {
    expect(
      run([
        card('Lusa', '2026-12-27T05:00:00Z'),
        card('Malam ini', '2026-12-25T16:59:00Z'),
        // 00.30 WIB tanggal 26, walau di UTC masih tanggal 25.
        card('Lewat tengah malam', '2026-12-25T17:30:00Z'),
        card('Kemarin', '2026-12-24T10:00:00Z'),
        card('Tadi pagi', '2026-12-25T01:00:00Z'),
      ]),
    ).toEqual({
      late: ['Kemarin', 'Tadi pagi'],
      days: [
        ['2026-12-25', ['Malam ini']],
        ['2026-12-26', ['Lewat tengah malam']],
        ['2026-12-27', ['Lusa']],
      ],
    });
  });

  it('yang selesai, tanpa tenggat, atau di papan arsip dan ruang lain tidak ikut', () => {
    const due = '2026-12-26T05:00:00Z';
    expect(
      run([
        card('Selesai', due, { completed_at: due }),
        card('Tanpa tenggat', null),
        card('Arsip', due, { board_id: 'arsip' }),
        card('Ruang lain', due, { board_id: 'b9' }),
      ]),
    ).toEqual({ late: [], days: [] });
  });
});
