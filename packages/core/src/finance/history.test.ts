import { describe, expect, it } from 'vitest';
import type { FinanceExpenseRow, FinanceIncomeRow, FinanceTransferRow } from '../schemas';
import { financeHistory, historyDays, spendingByPocket } from './history';
import { periodOf } from './period';

const TZ = 'Asia/Jakarta';
const base = (id: string, created_at: string) => ({
  id,
  user_id: 'u',
  created_at,
  updated_at: created_at,
  deleted_at: null,
});
const out = (
  id: string,
  spent_at: string,
  extra: Partial<FinanceExpenseRow> = {},
): FinanceExpenseRow => ({
  ...base(id, spent_at),
  pocket_id: 'makan',
  amount: 10_000,
  spent_at,
  note: null,
  ...extra,
});
const income = (id: string, received_on: string, created_at: string): FinanceIncomeRow => ({
  ...base(id, created_at),
  amount: 1_000_000,
  received_on,
  period_start: '2026-12-01',
  kind: 'other',
  note: null,
  allocation: {},
});
const move = (
  id: string,
  created_at: string,
  extra: Partial<FinanceTransferRow> = {},
): FinanceTransferRow => ({
  ...base(id, created_at),
  from_pocket_id: 'makan',
  to_pocket_id: 'ingin',
  to_goal_id: null,
  amount: 5_000,
  kind: 'manual',
  period_start: '2026-12-01',
  note: null,
  ...extra,
});

describe('financeHistory (uang keluar, masuk, dan pindah dalam satu daftar)', () => {
  it('yang terbaru di atas, memakai hari lokal', () => {
    const list = financeHistory(
      {
        // 18.30 UTC = 01.30 WIB hari berikutnya.
        expenses: [
          out('malam', '2026-12-27T18:30:00.000Z'),
          out('siang', '2026-12-27T05:00:00.000Z'),
        ],
        incomes: [income('proyek', '2026-12-27', '2026-12-27T04:00:00.000Z')],
        transfers: [move('pindah', '2026-12-27T06:00:00.000Z')],
      },
      TZ,
    );
    expect(list.map((e) => [e.kind, e.row.id, e.day])).toEqual([
      ['out', 'malam', '2026-12-28'],
      ['move', 'pindah', '2026-12-27'],
      ['out', 'siang', '2026-12-27'],
      ['in', 'proyek', '2026-12-27'],
    ]);
  });

  it('yang dihapus dan penutupan periode tidak ikut', () => {
    const list = financeHistory(
      {
        expenses: [
          out('hapus', '2026-12-27T05:00:00.000Z', { deleted_at: '2026-12-28T00:00:00Z' }),
        ],
        incomes: [],
        transfers: [move('tutup', '2026-12-01T00:00:00.000Z', { kind: 'rollover' })],
      },
      TZ,
    );
    expect(list).toEqual([]);
  });

  it('per hari, dengan jumlah uang keluarnya saja', () => {
    const days = historyDays(
      financeHistory(
        {
          expenses: [
            out('a', '2026-12-27T05:00:00.000Z'),
            out('b', '2026-12-27T06:00:00.000Z', { amount: 15_000 }),
            out('c', '2026-12-26T06:00:00.000Z'),
          ],
          incomes: [income('proyek', '2026-12-25', '2026-12-25T04:00:00.000Z')],
          transfers: [move('pindah', '2026-12-26T06:00:00.000Z')],
        },
        TZ,
      ),
    );
    expect(days.map((d) => [d.day, d.entries.length, d.spent])).toEqual([
      ['2026-12-27', 2, 25_000],
      ['2026-12-26', 2, 10_000],
      ['2026-12-25', 1, 0],
    ]);
  });
});

describe('spendingByPocket (uangnya habis ke mana)', () => {
  const pockets = [
    { id: 'butuh', parent_id: null },
    { id: 'makan', parent_id: 'butuh' },
    { id: 'transport', parent_id: 'butuh' },
    { id: 'ingin', parent_id: null },
    { id: 'lama', parent_id: null },
  ];
  const day = '2026-12-10T05:00:00.000Z';

  it('sub-pos dihitung ke induknya dan yang terbanyak di atas', () => {
    const rows = spendingByPocket(
      pockets,
      [
        out('1', day, { pocket_id: 'makan', amount: 30_000 }),
        out('2', day, { pocket_id: 'transport', amount: 20_000 }),
        out('3', day, { pocket_id: 'ingin', amount: 80_000 }),
        // Pos yang sudah diarsipkan tetap terhitung, supaya jumlahnya sama dengan uang keluar.
        out('4', day, { pocket_id: 'lama', amount: 5_000 }),
        out('5', '2026-11-10T05:00:00.000Z', { pocket_id: 'lama', amount: 99_000 }),
        out('6', day, { pocket_id: 'makan', amount: 99_000, deleted_at: day }),
      ],
      periodOf('2026-12-28', 1),
      TZ,
    );
    expect(rows).toEqual([
      { pocketId: 'ingin', amount: 80_000, parts: [] },
      {
        pocketId: 'butuh',
        amount: 50_000,
        parts: [
          { pocketId: 'makan', amount: 30_000 },
          { pocketId: 'transport', amount: 20_000 },
        ],
      },
      { pocketId: 'lama', amount: 5_000, parts: [] },
    ]);
  });
});
