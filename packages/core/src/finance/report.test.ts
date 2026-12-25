import { describe, expect, it } from 'vitest';
import type { ClosingPocket } from './closing';
import { expensesToCsv, financeReport } from './report';

const TZ = 'Asia/Jakarta';
const pocket = (id: string): ClosingPocket => ({
  id,
  parent_id: null,
  is_archived: false,
  deleted_at: null,
  rollover: 'carry',
  rollover_goal_id: null,
});
const income = (period_start: string, allocation: Record<string, number>) => ({
  amount: Object.values(allocation).reduce((a, b) => a + b, 0),
  allocation,
  period_start,
  deleted_at: null,
});
const expense = (
  pocket_id: string,
  amount: number,
  spent_at: string,
  note: string | null = null,
) => ({
  id: `${pocket_id}-${spent_at}`,
  pocket_id,
  amount,
  spent_at,
  note,
  deleted_at: null,
});

const data = {
  pockets: [pocket('makan'), pocket('jajan')],
  incomes: [
    income('2026-10-25', { makan: 1_000_000, jajan: 200_000 }),
    income('2026-11-25', { makan: 1_000_000, jajan: 200_000 }),
  ],
  expenses: [
    expense('makan', 1_200_000, '2026-11-01T05:00:00Z'),
    expense('jajan', 50_000, '2026-11-02T05:00:00Z'),
    expense('makan', 700_000, '2026-12-01T05:00:00Z'),
    expense('jajan', 300_000, '2026-12-02T05:00:00Z'),
  ],
  transfers: [],
};

describe('financeReport (12 §5 Laporan)', () => {
  const r = financeReport(data, {
    payday: 25,
    today: '2026-12-14',
    timeZone: TZ,
    activeGoalIds: new Set(),
    periods: 6,
  });

  it('periode terbaru di akhir, maksimal 6, hanya sejak ada data', () => {
    expect(r.periods.map((p) => p.period.start)).toEqual(['2026-10-25', '2026-11-25']);
  });

  it('rencana vs realisasi per pos memakai bawaan periode lalu', () => {
    const [oct, nov] = r.periods;
    expect(oct?.pockets.makan).toEqual({ plan: 1_000_000, spent: 1_200_000, remaining: -200_000 });
    expect(nov?.pockets.makan).toEqual({ plan: 800_000, spent: 700_000, remaining: 100_000 });
    expect(nov?.pockets.jajan).toEqual({ plan: 350_000, spent: 300_000, remaining: 50_000 });
    expect(nov).toMatchObject({ income: 1_200_000, spent: 1_000_000 });
  });

  it('pos yang paling sering lewat batas (periode berjalan tidak dihitung)', () => {
    expect(r.overruns).toEqual([{ pocketId: 'makan', count: 1 }]);
  });
});

describe('laporan pos bertingkat (T3)', () => {
  it('induk memuat sub-posnya; lewat batas hanya dihitung di sub-pos', () => {
    const report = financeReport(
      {
        pockets: [
          pocket('kebutuhan'),
          { ...pocket('makan'), parent_id: 'kebutuhan' },
          { ...pocket('transport'), parent_id: 'kebutuhan' },
        ],
        incomes: [
          {
            amount: 1_000_000,
            allocation: { kebutuhan: 1_000_000, makan: 700_000, transport: 300_000 },
            period_start: '2026-10-25',
            deleted_at: null,
          },
        ],
        expenses: [
          expense('makan', 200_000, '2026-11-01T05:00:00Z'),
          expense('transport', 1_000_000, '2026-11-01T05:00:00Z'),
        ],
        transfers: [],
      },
      { payday: 25, today: '2026-12-14', timeZone: TZ, activeGoalIds: new Set(), periods: 6 },
    );
    expect(report.periods[0]?.pockets.kebutuhan).toEqual({
      plan: 1_000_000,
      spent: 1_200_000,
      remaining: -200_000,
    });
    expect(report.overruns).toEqual([{ pocketId: 'transport', count: 1 }]);
  });
});

describe('expensesToCsv', () => {
  it('BOM, waktu lokal, urut waktu, escaping & pencegah formula', () => {
    const csv = expensesToCsv(
      [
        expense('jajan', 15_000, '2026-12-02T05:00:00Z', '=HYPERLINK("x")'),
        expense('makan', 25_000, '2026-12-01T15:30:00Z', 'nasi, teh'),
      ],
      {
        headers: ['Waktu', 'Pos', 'Nominal', 'Catatan'],
        pocketName: (id) => (id === 'makan' ? 'Makan' : 'Jajan'),
        timeZone: TZ,
      },
    );
    expect(csv).toBe(
      '﻿Waktu,Pos,Nominal,Catatan\r\n' +
        '2026-12-01 22:30,Makan,25000,"nasi, teh"\r\n' +
        `2026-12-02 12:00,Jajan,15000,"'=HYPERLINK(""x"")"`,
    );
  });
});
