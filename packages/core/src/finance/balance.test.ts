import { describe, expect, it } from 'vitest';
import {
  alignToPayday,
  dailyAllowance,
  goalSaved,
  periodAllocated,
  periodBalances,
  previewExpense,
  type FinanceData,
} from './balance';
import { periodOf } from './period';

const TZ = 'Asia/Jakarta';
const period = periodOf('2026-12-14', 25); // 25 Nov – 24 Des

const pocket = (id: string, parent_id: string | null = null, extra = {}) => ({
  id,
  parent_id,
  is_archived: false,
  deleted_at: null,
  ...extra,
});
const income = (
  amount: number,
  allocation: Record<string, number>,
  period_start = '2026-11-25',
) => ({
  amount,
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
const transfer = (t: Partial<FinanceData['transfers'][number]>) => ({
  from_pocket_id: null,
  to_pocket_id: null,
  to_goal_id: null,
  amount: 0,
  kind: 'manual' as const,
  period_start: '2026-11-25',
  deleted_at: null,
  ...t,
});

const base: FinanceData = {
  pockets: [pocket('butuh'), pocket('makan', 'butuh'), pocket('tabung')],
  incomes: [income(5_000_000, { butuh: 3_000_000, makan: 1_800_000, tabung: 1_500_000 })],
  expenses: [],
  transfers: [],
};

describe('periodBalances (12 §2 sisa jatah)', () => {
  it('jatah sub-pos terpisah dari bagian induk; total induk = miliknya + anak', () => {
    const r = periodBalances(base, period, TZ);
    expect(r.pockets.makan).toMatchObject({
      allocated: 1_800_000,
      own: 1_800_000,
      total: 1_800_000,
    });
    expect(r.pockets.butuh).toMatchObject({
      allocated: 1_200_000,
      own: 1_200_000,
      total: 3_000_000,
    });
    // 5 jt − 3 jt − 1,5 jt = 500 rb tidak teralokasi → sisa uang umum.
    expect(r.general).toBe(500_000);
    expect(r.remaining).toBe(5_000_000);
  });

  it('pengeluaran mengikuti hari lokal; di luar periode tidak dihitung', () => {
    const r = periodBalances(
      {
        ...base,
        expenses: [
          expense('makan', 25_000, '2026-12-14T05:00:00.000Z'),
          // 24 Des 23:30 WIB = masih periode ini
          expense('makan', 10_000, '2026-12-24T16:30:00.000Z'),
          // 25 Des 00:30 WIB = periode berikutnya
          expense('makan', 99_000, '2026-12-24T17:30:00.000Z'),
          {
            ...expense('makan', 77_000, '2026-12-14T05:00:00.000Z'),
            deleted_at: '2026-12-14T06:00:00.000Z',
          },
        ],
      },
      period,
      TZ,
    );
    expect(r.pockets.makan).toMatchObject({ spent: 35_000, own: 1_765_000 });
    expect(r.spent).toBe(35_000);
  });

  it('bawaan (rollover) dan transfer manual', () => {
    const r = periodBalances(
      {
        ...base,
        transfers: [
          transfer({
            kind: 'rollover',
            from_pocket_id: 'makan',
            to_pocket_id: 'makan',
            amount: -120_000,
          }),
          transfer({ kind: 'rollover', from_pocket_id: 'tabung', amount: 50_000 }),
          transfer({ from_pocket_id: 'tabung', to_pocket_id: 'makan', amount: 200_000 }),
          transfer({ from_pocket_id: 'tabung', to_goal_id: 'laptop', amount: 300_000 }),
          transfer({
            kind: 'rollover',
            from_pocket_id: 'makan',
            to_pocket_id: 'makan',
            amount: 9,
            period_start: '2026-10-25',
          }),
        ],
      },
      period,
      TZ,
    );
    expect(r.pockets.makan).toMatchObject({
      carried: -120_000,
      transferIn: 200_000,
      own: 1_880_000,
    });
    expect(r.pockets.tabung).toMatchObject({ transferOut: 500_000, own: 1_000_000 });
    expect(r.general).toBe(550_000);
  });

  it('pos dihapus/diarsipkan: sisanya masuk sisa uang umum', () => {
    const r = periodBalances(
      {
        ...base,
        pockets: [
          pocket('butuh'),
          pocket('makan', 'butuh'),
          pocket('tabung', null, { is_archived: true }),
        ],
      },
      period,
      TZ,
    );
    expect(r.pockets.tabung).toBeUndefined();
    expect(r.general).toBe(2_000_000);
  });

  it('sub-pos dihapus di bawah induk aktif: tidak dihitung dua kali', () => {
    const r = periodBalances(
      {
        ...base,
        pockets: [
          pocket('butuh'),
          pocket('makan', 'butuh', { deleted_at: '2026-12-01T00:00:00Z' }),
          pocket('tabung'),
        ],
      },
      period,
      TZ,
    );
    expect(r.pockets.butuh?.total).toBe(1_200_000);
    expect(r.general).toBe(500_000 + 1_800_000);
    expect(r.remaining).toBe(5_000_000);
  });

  it('induk diarsipkan: sub-pos aktif tetap tampil dan dihitung', () => {
    const r = periodBalances(
      {
        ...base,
        pockets: [
          pocket('butuh', null, { is_archived: true }),
          pocket('makan', 'butuh'),
          pocket('tabung'),
        ],
      },
      period,
      TZ,
    );
    expect(r.pockets.makan?.total).toBe(1_800_000);
    expect(r.general).toBe(500_000 + 1_200_000);
    expect(r.remaining).toBe(5_000_000);
  });

  it('pemasukan di periode lain tidak dihitung; jatah dijumlah dari semua pemasukan periode', () => {
    const data = {
      ...base,
      incomes: [
        ...base.incomes,
        income(1_000_000, { tabung: 1_000_000 }),
        income(9, { tabung: 9 }, '2026-10-25'),
      ],
    };
    expect(periodBalances(data, period, TZ).pockets.tabung?.allocated).toBe(2_500_000);
    expect(periodAllocated(data.incomes, '2026-11-25')).toEqual({
      butuh: 3_000_000,
      makan: 1_800_000,
      tabung: 2_500_000,
    });
  });
});

describe('jatah harian & pratinjau', () => {
  it('dibulatkan ke bawah per Rp500, tidak pernah minus', () => {
    expect(dailyAllowance(1_000_000, 11, 500)).toBe(90_500);
    expect(dailyAllowance(-5000, 3, 500)).toBe(0);
    expect(dailyAllowance(1000, 0, 500)).toBe(1000);
  });

  it('pratinjau sisa setelah pengeluaran', () => {
    expect(previewExpense(100_000, 25_000, 5, 500)).toEqual({
      after: 75_000,
      perDay: 15_000,
      over: false,
    });
    expect(previewExpense(10_000, 25_000, 5, 500)).toEqual({
      after: -15_000,
      perDay: 0,
      over: true,
    });
  });
});

describe('target', () => {
  it('terkumpul = Σ transfer masuk yang tidak dihapus', () => {
    expect(
      goalSaved('laptop', [
        transfer({ from_pocket_id: 'tabung', to_goal_id: 'laptop', amount: 300_000 }),
        transfer({
          kind: 'rollover',
          from_pocket_id: 'tabung',
          to_goal_id: 'laptop',
          amount: 50_000,
          period_start: '2026-12-25',
        }),
        {
          ...transfer({ from_pocket_id: 'tabung', to_goal_id: 'laptop', amount: 1 }),
          deleted_at: '2026-12-01T00:00:00Z',
        },
        transfer({ from_pocket_id: 'tabung', to_goal_id: 'motor', amount: 7 }),
      ]),
    ).toBe(350_000);
  });
});

describe('alignToPayday', () => {
  it('memetakan period_start pemasukan & transfer manual ke periode gajian sekarang', () => {
    const aligned = alignToPayday(
      {
        pockets: [],
        incomes: [{ amount: 1, allocation: {}, period_start: '2026-11-25', deleted_at: null }],
        expenses: [],
        transfers: [
          {
            from_pocket_id: 'a',
            to_pocket_id: null,
            to_goal_id: 'g',
            amount: 1,
            kind: 'manual',
            period_start: '2026-11-25',
            deleted_at: null,
          },
          {
            from_pocket_id: 'a',
            to_pocket_id: 'a',
            to_goal_id: null,
            amount: 1,
            kind: 'rollover',
            period_start: '2026-11-25',
            deleted_at: null,
          },
        ],
      },
      1,
    );
    expect(aligned.incomes[0]?.period_start).toBe('2026-11-01');
    expect(aligned.transfers[0]?.period_start).toBe('2026-11-01');
    // Baris penutupan tidak disentuh: dihitung ulang dan dibandingkan apa adanya.
    expect(aligned.transfers[1]?.period_start).toBe('2026-11-25');
  });
});
