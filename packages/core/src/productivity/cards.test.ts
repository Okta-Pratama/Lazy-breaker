import { describe, expect, it } from 'vitest';
import {
  completionPatch,
  describeDue,
  dueStatus,
  filterCards,
  checklistRows,
  parseChecklist,
  parseChecklists,
  planCardReminders,
  myOpenTasks,
  quickDue,
  tasksForToday,
  workingColumn,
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

describe('describeDue', () => {
  const at = (day: string, hhmm: string, now = NOW) =>
    describeDue(wib(day, hhmm).toISOString(), now, OPTS);

  it('yang lewat: jamnya bila hari ini, "kemarin", lalu jumlah harinya', () => {
    expect(at('2026-12-09', '08:00')).toEqual({ kind: 'lateToday', timed: true });
    expect(at('2026-12-08', '17:00')).toEqual({ kind: 'lateYesterday', timed: true });
    expect(at('2026-12-06', '17:00')).toEqual({ kind: 'lateDays', days: 3, timed: true });
    expect(at('2026-11-26', '17:00')).toEqual({ kind: 'lateDays', days: 13, timed: true });
  });

  it('dua pekan atau lebih: tanggalnya lebih jelas daripada jumlah hari', () => {
    expect(at('2026-11-25', '17:00').kind).toBe('lateLong');
  });

  it('yang akan datang: hari ini, besok, nama harinya, lalu tanggalnya', () => {
    expect(at('2026-12-09', '23:00').kind).toBe('today');
    expect(at('2026-12-10', '20:00').kind).toBe('tomorrow');
    expect(at('2026-12-13', '20:00').kind).toBe('weekday');
    expect(at('2026-12-15', '20:00').kind).toBe('weekday');
    expect(at('2026-12-16', '20:00').kind).toBe('date');
  });

  it('23.59 berarti sampai akhir hari, jamnya tidak perlu ditulis', () => {
    expect(at('2026-12-10', '23:59')).toEqual({ kind: 'tomorrow', timed: false });
  });

  it('memakai batas hari pengguna: jam 01.00 masih hari yang sama', () => {
    const late = wib('2026-12-10', '01:00');
    expect(at('2026-12-10', '03:30', late).kind).toBe('today');
    expect(at('2026-12-10', '20:00', late).kind).toBe('tomorrow');
    expect(at('2026-12-09', '23:00', late).kind).toBe('lateToday');
  });
});

describe('tasksForToday', () => {
  const ME = 'aku';
  const card = (id: string, over: object = {}) => ({
    id,
    user_id: ME,
    assignee_id: null as string | null,
    due_at: null as string | null,
    completed_at: null as string | null,
    created_at: '2026-12-01T00:00:00.000Z',
    priority: 2,
    ...over,
  });
  const ids = (cards: ReturnType<typeof card>[]) =>
    tasksForToday(cards, ME, NOW, OPTS).map((x) => x.card.id);

  it('hanya tugasku dan kartu buatanku yang belum ditugaskan ke siapa pun', () => {
    const due_at = wib('2026-12-09', '20:00').toISOString();
    expect(
      ids([
        card('punyaku', { due_at }),
        card('ditugaskan ke orang lain', { due_at, assignee_id: 'nadia' }),
        card('ditugaskan ke saya', { due_at, user_id: 'nadia', assignee_id: ME }),
        card('buatan orang, belum ada yang ambil', { due_at, user_id: 'nadia' }),
      ]),
    ).toEqual(['punyaku', 'ditugaskan ke saya']);
  });

  it('paling mendesak dulu; yang ditugaskan ke saya ikut walau tanpa tenggat dekat', () => {
    expect(
      ids([
        card('tanpa tenggat, tugas tim', { assignee_id: ME }),
        card('tanpa tenggat, pribadi'),
        card('bulan depan, pribadi', { due_at: wib('2027-01-20', '08:00').toISOString() }),
        card('bulan depan, tim', {
          assignee_id: ME,
          due_at: wib('2027-01-20', '08:00').toISOString(),
        }),
        card('pekan ini', { due_at: wib('2026-12-12', '08:00').toISOString() }),
        card('terlambat', { due_at: wib('2026-12-05', '08:00').toISOString() }),
        card('sudah selesai', {
          due_at: wib('2026-12-05', '08:00').toISOString(),
          completed_at: NOW.toISOString(),
        }),
      ]),
    ).toEqual(['terlambat', 'pekan ini', 'bulan depan, tim', 'tanpa tenggat, tugas tim']);
  });

  it('menyertakan status tenggatnya', () => {
    const [first] = tasksForToday(
      [card('a', { due_at: wib('2026-12-05', '08:00').toISOString() })],
      ME,
      NOW,
      OPTS,
    );
    expect(first?.status).toBe('overdue');
  });
});

describe('myOpenTasks', () => {
  const ME = 'aku';
  const card = (id: string, over: object = {}) => ({
    id,
    user_id: ME,
    assignee_id: null as string | null,
    due_at: null as string | null,
    completed_at: null as string | null,
    created_at: '2026-12-01T00:00:00.000Z',
    priority: 2,
    ...over,
  });
  const ids = (cards: ReturnType<typeof card>[]) =>
    myOpenTasks(cards, ME, NOW, OPTS).map((x) => x.card.id);

  it('semua tugasku yang belum selesai, juga yang tanpa tenggat; milik orang lain tidak ikut', () => {
    expect(
      ids([
        card('tanpa tenggat'),
        card('sudah selesai', { completed_at: NOW.toISOString() }),
        card('ditugaskan ke orang lain', { assignee_id: 'nadia' }),
        card('ditugaskan ke saya', { user_id: 'nadia', assignee_id: ME }),
        card('buatan orang, belum ada yang ambil', { user_id: 'nadia' }),
      ]),
    ).toEqual(['tanpa tenggat', 'ditugaskan ke saya']);
  });

  it('tenggat terdekat dulu, yang tanpa tenggat di bawah menurut prioritasnya', () => {
    expect(
      ids([
        card('santai', { priority: 1 }),
        card('penting', { priority: 3 }),
        card('bulan depan', { due_at: wib('2027-01-20', '08:00').toISOString() }),
        card('besok', { due_at: wib('2026-12-10', '08:00').toISOString() }),
        card('terlambat', { due_at: wib('2026-12-05', '08:00').toISOString() }),
      ]),
    ).toEqual(['terlambat', 'besok', 'bulan depan', 'penting', 'santai']);
  });

  it('tenggat yang sama: prioritas tinggi dulu, lalu yang baru ditulis', () => {
    const due_at = wib('2026-12-10', '08:00').toISOString();
    expect(
      ids([
        card('lama', { due_at }),
        card('baru', { due_at, created_at: '2026-12-08T00:00:00.000Z' }),
        card('penting', { due_at, priority: 3 }),
      ]),
    ).toEqual(['penting', 'baru', 'lama']);
  });
});

describe('quickDue', () => {
  const at = (choice: Parameters<typeof quickDue>[0], now = NOW) => quickDue(choice, now, OPTS);

  it('sampai akhir hari yang dipilih (23.59 waktu pengguna)', () => {
    expect(at('today')).toBe(wib('2026-12-09', '23:59').toISOString());
    expect(at('tomorrow')).toBe(wib('2026-12-10', '23:59').toISOString());
    expect(at('none')).toBeNull();
  });

  it('pekan ini berarti Minggu; di hari Minggu berarti Minggu berikutnya', () => {
    expect(at('week')).toBe(wib('2026-12-13', '23:59').toISOString());
    expect(at('week', wib('2026-12-13', '10:00'))).toBe(wib('2026-12-20', '23:59').toISOString());
  });

  it('lewat tengah malam masih hari yang sama sampai batas hari pengguna', () => {
    expect(at('tomorrow', wib('2026-12-10', '01:00'))).toBe(
      wib('2026-12-10', '23:59').toISOString(),
    );
    // "Hari ini" pukul 01.00 tidak boleh menunjuk 23.59 yang sudah lewat.
    expect(at('today', wib('2026-12-10', '01:00'))).toBe(wib('2026-12-10', '03:59').toISOString());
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

describe('beberapa checklist dalam satu tugas', () => {
  const item = (id: string, done = false) => ({ id, text: id, done });
  const heading = (id: string, text: string) => ({ id, text, done: false, title: true });

  it('judul membagi butirnya, dan checklist lama tanpa judul tetap terbaca', () => {
    const rows = [item('a', true), heading('t1', 'Belajar'), item('b'), heading('t2', '')];
    expect(parseChecklists(rows)).toEqual([
      { id: 'untitled', title: '', items: [item('a', true)] },
      { id: 't1', title: 'Belajar', items: [item('b')] },
      { id: 't2', title: '', items: [] },
    ]);
    expect(checklistRows(parseChecklists(rows))).toEqual(rows);
    // Judul bukan butir: tidak ikut dihitung.
    expect(parseChecklist(rows).map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('checklist lama yang diberi judul mendapat baris judul sendiri', () => {
    const [list] = parseChecklists([item('a')]);
    if (!list) throw new Error('kosong');
    expect(checklistRows([{ ...list, title: ' Bahan ' }])).toEqual([
      heading('title-a', 'Bahan'),
      item('a'),
    ]);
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
    assignee_id: null,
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
  it('orangnya: salah satu yang dipilih, termasuk yang belum diambil siapa pun', () => {
    const team = [card({ assignee_id: 'a' }), card({ assignee_id: 'b' }), card({})];
    const who = (assignees: CardFilter['assignees']) =>
      filterCards(team, { assignees }, NOW, OPTS).map((c) => team.indexOf(c));
    expect(who(['a'])).toEqual([0]);
    expect(who(['b', null])).toEqual([1, 2]);
    expect(who([])).toEqual([0, 1, 2]);
  });
});

describe('planCardReminders', () => {
  const base = {
    id: 'c0000000-0000-4000-8000-000000000001',
    title: 'Tugas Basis Data',
    completed_at: null,
    deleted_at: null,
  };
  it('pengingat 1 jam sebelum tenggat, kanal tugas, dengan tombol selesai', () => {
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
      channel: 'tugas',
      title: 'Tugas Basis Data',
      offsetMinutes: 60,
      at: wib('2026-12-09', '14:00').toISOString(),
      startsAt: wib('2026-12-09', '15:00').toISOString(),
      actions: ['finish'],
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

describe('kolom kartu yang mulai dikerjakan', () => {
  const board = (...titles: string[]) =>
    titles.map((title) => ({ id: title, title, is_done_column: title === 'Selesai' }));

  it('papan bawaan: dari Akan Dikerjakan ke Sedang Dikerjakan', () => {
    const columns = board('Akan Dikerjakan', 'Sedang Dikerjakan', 'Selesai');
    expect(workingColumn(columns, 'Akan Dikerjakan')?.id).toBe('Sedang Dikerjakan');
  });

  it('nama kolomnya didahulukan, letaknya cadangan', () => {
    expect(workingColumn(board('Ide', 'To do', 'Doing', 'Cek', 'Selesai'), 'Ide')?.id).toBe(
      'Doing',
    );
    expect(workingColumn(board('Akan', 'Jalan', 'Selesai'), 'Akan')?.id).toBe('Jalan');
  });

  it('tidak pernah mundur, dan yang selesai tidak dibuka lagi', () => {
    const columns = board('Akan', 'Sedang', 'Cek', 'Selesai');
    expect(workingColumn(columns, 'Sedang')).toBeNull();
    expect(workingColumn(columns, 'Cek')).toBeNull();
    expect(workingColumn(columns, 'Selesai')).toBeNull();
  });

  it('papan tanpa kolom antara: tetap di tempat', () => {
    expect(workingColumn(board('Daftar', 'Selesai'), 'Daftar')).toBeNull();
    expect(workingColumn([], 'Daftar')).toBeNull();
  });
});
