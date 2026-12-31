import { describe, expect, it } from 'vitest';
import { dayTasks } from './day-tasks';

const options = { timeZone: 'Asia/Jakarta', dayStart: '04:00' };
/** Rabu, 30 Des 2026, 10.00 WIB. */
const now = new Date('2026-12-30T03:00:00Z');
const columns = [
  { id: 'todo', board_id: 'b', position: 1, is_done_column: false },
  { id: 'doing', board_id: 'b', position: 2, is_done_column: false },
  { id: 'done', board_id: 'b', position: 3, is_done_column: true },
  { id: 'other-todo', board_id: 'c', position: 5, is_done_column: false },
];
const card = (id: string, over: Partial<Parameters<typeof dayTasks>[0][number]> = {}) => ({
  id,
  column_id: 'todo',
  due_at: null,
  completed_at: null,
  ...over,
});
const run = (cards: ReturnType<typeof card>[], running: string | null = null) => {
  const { done, open } = dayTasks(cards, columns, running, now, options);
  return { done: done.map((c) => c.id), open: open.map((c) => c.id) };
};

describe('dayTasks', () => {
  it('menghitung yang selesai hari ini, bertenggat hari ini, terlambat, dan sedang dikerjakan', () => {
    expect(
      run([
        card('nanti'),
        card('besok', { due_at: '2026-12-31T05:00:00Z' }),
        card('sedang', { column_id: 'doing' }),
        card('malam', { due_at: '2026-12-30T16:59:00Z' }),
        card('telat', { due_at: '2026-12-28T05:00:00Z' }),
        card('beres', { column_id: 'done', completed_at: '2026-12-30T01:00:00Z' }),
        card('kemarin', { column_id: 'done', completed_at: '2026-12-29T05:00:00Z' }),
      ]),
    ).toEqual({ done: ['beres'], open: ['telat', 'malam', 'sedang'] });
  });

  it('memakai batas hari pengguna, bukan tengah malam', () => {
    // 02.00 WIB masih termasuk hari sebelumnya bila harinya mulai 04.00.
    expect(
      run([card('dini hari', { column_id: 'done', completed_at: '2026-12-29T19:00:00Z' })]).done,
    ).toEqual([]);
  });

  it('kolom pertama tiap papan belum dihitung sedang dikerjakan', () => {
    expect(run([card('a', { column_id: 'other-todo' })]).open).toEqual([]);
  });

  it('kartu yang timernya berjalan ikut dihitung walau belum pindah kolom', () => {
    expect(run([card('a'), card('b')], 'b').open).toEqual(['b']);
  });

  it('kartu di kolom yang tidak dikenal tidak dianggap sedang dikerjakan', () => {
    expect(run([card('a', { column_id: 'hilang' })]).open).toEqual([]);
  });
});
