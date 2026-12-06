import { describe, expect, it } from 'vitest';
import {
  completionPatch,
  dueStatus,
  filterCards,
  parseChecklist,
  planCardReminders,
  type CardFilter,
  type FilterableCard,
} from './cards';

const OPTS = { timeZone: 'Asia/Jakarta', dayStart: '04:00' };
/** Jam WIB → Date. */
const wib = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00+07:00`);
const NOW = wib('2026-12-09', '10:00'); // Rabu

describe('dueStatus', () => {
  it('kosong → null', () => expect(dueStatus(null, NOW, OPTS)).toBeNull());
  it('sudah lewat → overdue', () =>
    expect(dueStatus(wib('2026-12-09', '09:59').toISOString(), NOW, OPTS)).toBe('overdue'));
  it('nanti hari ini (sampai batas hari 04:00 besok) → today', () => {
    expect(dueStatus(wib('2026-12-09', '23:00').toISOString(), NOW, OPTS)).toBe('today');
    expect(dueStatus(wib('2026-12-10', '03:30').toISOString(), NOW, OPTS)).toBe('today');
  });
  it('sampai Minggu ini → week; sesudahnya → later', () => {
    expect(dueStatus(wib('2026-12-13', '20:00').toISOString(), NOW, OPTS)).toBe('week');
    expect(dueStatus(wib('2026-12-14', '08:00').toISOString(), NOW, OPTS)).toBe('later');
  });
});

describe('parseChecklist', () => {
  it('membuang butir rusak', () => {
    expect(
      parseChecklist([
        { id: 'a', text: 'Satu', done: true },
        { id: 'b' },
        'x',
        null,
        { id: 'c', text: '', done: false },
      ]),
    ).toEqual([{ id: 'a', text: 'Satu', done: true }]);
    expect(parseChecklist('bukan array')).toEqual([]);
  });
});

describe('completionPatch', () => {
  it('masuk kolom selesai mengisi completed_at, keluar mengosongkan', () => {
    expect(completionPatch({ completed_at: null }, true, NOW)).toEqual({
      completed_at: NOW.toISOString(),
    });
    expect(completionPatch({ completed_at: '2026-12-01T00:00:00Z' }, false, NOW)).toEqual({
      completed_at: null,
    });
  });
  it('tidak berubah bila status sama (completed_at lama dipertahankan)', () => {
    expect(completionPatch({ completed_at: '2026-12-01T00:00:00Z' }, true, NOW)).toEqual({});
    expect(completionPatch({ completed_at: null }, false, NOW)).toEqual({});
  });
});

describe('filterCards', () => {
  const card = (over: Partial<FilterableCard>): FilterableCard => ({
    labels: [],
    priority: 2,
    due_at: null,
    ...over,
  });
  const cards = [
    card({ labels: ['kuliah'], priority: 3, due_at: wib('2026-12-08', '10:00').toISOString() }),
    card({
      labels: ['kerja', 'kuliah'],
      priority: 1,
      due_at: wib('2026-12-09', '20:00').toISOString(),
    }),
    card({ labels: [], priority: 2, due_at: wib('2026-12-12', '20:00').toISOString() }),
    card({ labels: ['kerja'] }),
  ];
  const run = (filter: CardFilter) =>
    filterCards(cards, filter, NOW, OPTS).map((c) => cards.indexOf(c));

  it('tanpa filter → semua', () => expect(run({})).toEqual([0, 1, 2, 3]));
  it('label (semua label terpilih harus ada)', () => {
    expect(run({ labels: ['kuliah'] })).toEqual([0, 1]);
    expect(run({ labels: ['kuliah', 'kerja'] })).toEqual([1]);
  });
  it('prioritas', () => expect(run({ priorities: [3, 1] })).toEqual([0, 1]));
  it('tenggat: terlambat, hari ini, minggu ini (termasuk hari ini & terlambat? tidak)', () => {
    expect(run({ due: 'overdue' })).toEqual([0]);
    expect(run({ due: 'today' })).toEqual([1]);
    expect(run({ due: 'week' })).toEqual([1, 2]);
  });
});

describe('planCardReminders', () => {
  const base = {
    id: 'c0000000-0000-4000-8000-000000000001',
    title: 'Tugas Basis Data',
    completed_at: null,
    deleted_at: null,
  };
  it('pengingat 1 jam sebelum tenggat, kanal jadwal, tanpa tombol aksi', () => {
    const items = planCardReminders(
      [{ ...base, due_at: wib('2026-12-09', '15:00').toISOString() }],
      {
        now: NOW,
        horizonDays: 14,
      },
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      occurrenceKey: `card:${base.id}`,
      kind: 'card',
      channel: 'jadwal',
      title: 'Tugas Basis Data',
      offsetMinutes: 60,
      at: wib('2026-12-09', '14:00').toISOString(),
      startsAt: wib('2026-12-09', '15:00').toISOString(),
      actions: [],
    });
  });
  it('melewati kartu selesai, terhapus, tanpa tenggat, lewat, atau di luar horizon', () => {
    const due = (d: string, h: string) => wib(d, h).toISOString();
    expect(
      planCardReminders(
        [
          { ...base, due_at: due('2026-12-09', '15:00'), completed_at: '2026-12-09T01:00:00Z' },
          { ...base, due_at: due('2026-12-09', '15:00'), deleted_at: '2026-12-09T01:00:00Z' },
          { ...base, due_at: null },
          { ...base, due_at: due('2026-12-09', '10:30') }, // pengingat 09:30 sudah lewat
          { ...base, due_at: due('2026-12-30', '10:30') },
        ],
        { now: NOW, horizonDays: 14 },
      ),
    ).toEqual([]);
  });
});
