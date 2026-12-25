import { describe, expect, it } from 'vitest';
import { periodBalances, type FinanceData } from './balance';
import { diffRollovers, financeTimeline, type ClosingPocket, type RolloverRow } from './closing';
import { periodOf } from './period';

const TZ = 'Asia/Jakarta';
const pocket = (
  id: string,
  rollover: ClosingPocket['rollover'],
  extra: Partial<ClosingPocket> = {},
): ClosingPocket => ({
  id,
  parent_id: null,
  is_archived: false,
  deleted_at: null,
  rollover,
  rollover_goal_id: null,
  ...extra,
});
const income = (period_start: string, allocation: Record<string, number>) => ({
  amount: Object.values(allocation).reduce((a, b) => a + b, 0),
  allocation,
  period_start,
  deleted_at: null,
});
const expense = (pocket_id: string, amount: number, spent_at: string) => ({
  pocket_id,
  amount,
  spent_at,
  deleted_at: null,
});

const pockets = [
  pocket('makan', 'carry'),
  pocket('jajan', 'reset'),
  pocket('tabung', 'to_goal', { rollover_goal_id: 'laptop' }),
  pocket('hilang', 'to_goal', { rollover_goal_id: 'dihapus' }),
];
const data: FinanceData & { pockets: ClosingPocket[] } = {
  pockets,
  incomes: [
    income('2026-11-25', { makan: 1_000_000, jajan: 300_000, tabung: 500_000, hilang: 100_000 }),
  ],
  expenses: [
    expense('makan', 1_100_000, '2026-12-01T05:00:00Z'), // lewat batas 100 rb
    expense('jajan', 200_000, '2026-12-02T05:00:00Z'),
  ],
  transfers: [],
};
const opts = { payday: 25, today: '2026-12-26', timeZone: TZ, activeGoalIds: new Set(['laptop']) };

describe('penutupan periode (12 §4)', () => {
  it('carry (minus ikut), reset ke sisa umum, to_goal ke target; target hilang = carry', () => {
    const t = financeTimeline(data, opts);
    expect(t.current).toEqual(periodOf('2026-12-26', 25));
    const rows: Record<string, RolloverRow> = Object.fromEntries(
      t.rollovers.map((r) => [r.from_pocket_id ?? '', r]),
    );
    expect(rows.makan).toMatchObject({
      to_pocket_id: 'makan',
      to_goal_id: null,
      amount: -100_000,
      period_start: '2026-12-25',
      kind: 'rollover',
    });
    expect(rows.jajan).toMatchObject({ to_pocket_id: null, to_goal_id: null, amount: 100_000 });
    expect(rows.tabung).toMatchObject({
      to_pocket_id: null,
      to_goal_id: 'laptop',
      amount: 500_000,
    });
    expect(rows.hilang).toMatchObject({ to_pocket_id: 'hilang', amount: 100_000 });
    expect(t.generalCarried).toBe(0);
  });

  it('sisa umum (reset) terbawa ke periode berikutnya', () => {
    const t = financeTimeline(data, opts);
    const withRows = { ...data, transfers: t.rollovers.map((r) => ({ ...r, deleted_at: null })) };
    const b = periodBalances(withRows, t.current, TZ, { generalCarried: t.generalCarried });
    expect(b.general).toBe(100_000);
    expect(b.pockets.makan?.own).toBe(-100_000);
  });

  it('beberapa periode terlewat ditutup berantai', () => {
    const t = financeTimeline(data, { ...opts, today: '2027-02-01' });
    const makan = t.rollovers
      .filter((r) => r.from_pocket_id === 'makan')
      .map((r) => [r.period_start, r.amount]);
    expect(makan).toEqual([
      ['2026-12-25', -100_000],
      ['2027-01-25', -100_000],
    ]);
    const jajan = t.rollovers.filter((r) => r.from_pocket_id === 'jajan');
    expect(jajan).toHaveLength(1);
    expect(t.generalCarried).toBe(100_000);
  });

  it('sisa 0 tidak dicatat; tanpa data tidak ada penutupan', () => {
    const t = financeTimeline(
      { ...data, expenses: [expense('makan', 1_000_000, '2026-12-01T05:00:00Z')] },
      opts,
    );
    expect(t.rollovers.find((r) => r.from_pocket_id === 'makan')).toBeUndefined();
    expect(financeTimeline({ ...data, incomes: [], expenses: [] }, opts).rollovers).toEqual([]);
    // Pengeluaran tanpa pemasukan tetap ditutup sebagai bawaan minus.
    expect(
      financeTimeline({ ...data, incomes: [] }, opts).rollovers.find(
        (r) => r.from_pocket_id === 'makan',
      )?.amount,
    ).toBe(-1_100_000);
  });

  it('dua perangkat dengan data sama menghasilkan baris yang sama (diff kosong)', () => {
    const a = financeTimeline(data, opts).rollovers;
    const b = financeTimeline(data, opts).rollovers;
    expect(b).toEqual(a);
    const existing = a.map((r) => ({ ...r, deleted_at: null }));
    expect(diffRollovers(b, existing)).toEqual({ upsert: [], remove: [] });
  });

  it('pengeluaran mundur mengubah penutupan: baris diperbarui atau dihapus', () => {
    const existing = financeTimeline(data, opts).rollovers.map((r) => ({ ...r, deleted_at: null }));
    const later = financeTimeline(
      {
        ...data,
        expenses: [
          ...data.expenses,
          expense('jajan', 100_000, '2026-12-20T05:00:00Z'),
          expense('tabung', 1, '2026-12-20T05:00:00Z'),
        ],
      },
      opts,
    ).rollovers;
    const diff = diffRollovers(later, existing);
    expect(diff.upsert.map((r) => [r.from_pocket_id, r.amount])).toEqual([['tabung', 499_999]]);
    expect(diff.remove.map((r) => r.from_pocket_id)).toEqual(['jajan']);
  });
});

describe('ketahanan timeline (review Fase 5D)', () => {
  it('mengganti tanggal gajian tidak menghilangkan pemasukan lama', () => {
    // Gaji dicatat saat gajian tgl 25 (period_start 2026-11-25), lalu gajian diganti ke tgl 1.
    const t = financeTimeline(
      { ...data, expenses: [] },
      { ...opts, payday: 1, today: '2026-12-10' },
    );
    expect(t.current.start).toBe('2026-12-01');
    const makan = t.rollovers.find((r) => r.from_pocket_id === 'makan');
    expect(makan).toMatchObject({ amount: 1_000_000, period_start: '2026-12-01' });
  });

  it('batas 60 periode dihitung mundur dari hari ini, bukan dari data tertua', () => {
    const t = financeTimeline(
      {
        ...data,
        incomes: [...data.incomes, income('2016-01-25', { makan: 1 })],
        expenses: [],
      },
      opts,
    );
    // Penutupan periode terakhir (2026-11-25 → 2026-12-25) tetap ada.
    expect(
      t.rollovers.find((r) => r.from_pocket_id === 'makan' && r.period_start === '2026-12-25'),
    ).toBeDefined();
  });
});

describe('aturan akhir periode diganti kemudian (uji pemakaian K36)', () => {
  const saved = (rows: RolloverRow[]) => rows.map((r) => ({ ...r, deleted_at: null }));
  const monthly = {
    incomes: ['2026-09-01', '2026-10-01', '2026-11-01'].map((d) => income(d, { makan: 100_000 })),
    expenses: [],
    transfers: [] as FinanceData['transfers'],
  };
  const at = (today: string, goals = ['laptop']) => ({
    payday: 1,
    today,
    timeZone: TZ,
    activeGoalIds: new Set(goals),
  });
  const carry = [pocket('makan', 'carry')];
  const toGoal = [pocket('makan', 'to_goal', { rollover_goal_id: 'laptop' })];
  const to = (rows: RolloverRow[]) =>
    rows.map((r) => [r.period_start, r.to_pocket_id ?? r.to_goal_id, r.amount]);

  it('periode yang sudah ditutup tetap memakai tujuan lamanya', () => {
    const before = financeTimeline({ ...monthly, pockets: carry }, at('2026-12-10')).rollovers;
    const after = financeTimeline(
      { ...monthly, pockets: toGoal, transfers: saved(before) },
      at('2026-12-10'),
    ).rollovers;
    expect(after).toEqual(before);
  });

  it('aturan baru mulai berlaku di penutupan berikutnya', () => {
    const before = financeTimeline({ ...monthly, pockets: carry }, at('2026-11-10')).rollovers;
    const after = financeTimeline(
      { ...monthly, pockets: toGoal, transfers: saved(before) },
      at('2026-12-10'),
    ).rollovers;
    expect(to(after)).toEqual([
      ['2026-10-01', 'makan', 100_000],
      ['2026-11-01', 'makan', 200_000],
      ['2026-12-01', 'laptop', 300_000],
    ]);
  });

  it('jumlahnya tetap dihitung ulang, dan yang jadi minus tetap di posnya', () => {
    const before = financeTimeline({ ...monthly, pockets: toGoal }, at('2026-12-10')).rollovers;
    const after = financeTimeline(
      {
        ...monthly,
        pockets: carry,
        transfers: saved(before),
        expenses: [
          expense('makan', 40_000, '2026-09-10T05:00:00Z'),
          expense('makan', 130_000, '2026-10-10T05:00:00Z'),
        ],
      },
      at('2026-12-10'),
    ).rollovers;
    expect(to(after)).toEqual([
      ['2026-10-01', 'laptop', 60_000],
      ['2026-11-01', 'makan', -30_000],
      ['2026-12-01', 'laptop', 70_000],
    ]);
  });

  it('target yang sudah tercapai: uang lama tetap di sana, sisa baru tetap di posnya', () => {
    const before = financeTimeline({ ...monthly, pockets: toGoal }, at('2026-11-10')).rollovers;
    const after = financeTimeline(
      { ...monthly, pockets: toGoal, transfers: saved(before) },
      { ...at('2026-12-10', []), keptGoalIds: new Set(['laptop']) },
    ).rollovers;
    expect(to(after)).toEqual([
      ['2026-10-01', 'laptop', 100_000],
      ['2026-11-01', 'laptop', 100_000],
      ['2026-12-01', 'makan', 100_000],
    ]);
  });

  it('target yang dihapus: uang yang sudah masuk ke sana kembali ke posnya', () => {
    const before = financeTimeline({ ...monthly, pockets: toGoal }, at('2026-12-10')).rollovers;
    const after = financeTimeline(
      { ...monthly, pockets: toGoal, transfers: saved(before) },
      at('2026-12-10', []),
    ).rollovers;
    expect(to(after).at(-1)).toEqual(['2026-12-01', 'makan', 300_000]);
  });
});
