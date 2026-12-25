/** Riwayat Keuangan (12 §5): semua uang keluar, masuk, dan pindah dalam satu daftar. */
import type {
  FinanceExpenseRow,
  FinanceIncomeRow,
  FinancePocketRow,
  FinanceTransferRow,
} from '../schemas';
import { toLocalDay } from '../time';
import type { FinancePeriod } from './period';

export type HistoryEntry =
  | { kind: 'out'; day: string; row: FinanceExpenseRow }
  | { kind: 'in'; day: string; row: FinanceIncomeRow }
  | { kind: 'move'; day: string; row: FinanceTransferRow };

export interface HistoryDay {
  day: string;
  entries: HistoryEntry[];
  /** Jumlah uang keluar hari itu. */
  spent: number;
}

/**
 * Terbaru di atas. Uang masuk tidak punya jam, jadi di hari yang sama urutannya mengikuti waktu
 * dicatat. Penutupan periode bukan perbuatan pengguna, jadi tidak ikut.
 */
export function financeHistory(
  rows: {
    expenses: readonly FinanceExpenseRow[];
    incomes: readonly FinanceIncomeRow[];
    transfers: readonly FinanceTransferRow[];
  },
  timeZone: string,
): HistoryEntry[] {
  const live = (row: { deleted_at: string | null }) => row.deleted_at === null;
  const entries: HistoryEntry[] = [
    ...rows.expenses
      .filter(live)
      .map((row) => ({ kind: 'out' as const, day: toLocalDay(row.spent_at, timeZone), row })),
    ...rows.incomes.filter(live).map((row) => ({ kind: 'in' as const, day: row.received_on, row })),
    ...rows.transfers
      .filter((row) => live(row) && row.kind === 'manual')
      .map((row) => ({ kind: 'move' as const, day: toLocalDay(row.created_at, timeZone), row })),
  ];
  return entries.sort(
    (a, b) =>
      b.day.localeCompare(a.day) ||
      Date.parse(b.row.created_at) - Date.parse(a.row.created_at) ||
      a.row.id.localeCompare(b.row.id),
  );
}

/** Riwayat yang sudah urut, dikelompokkan per hari. */
export function historyDays(entries: readonly HistoryEntry[]): HistoryDay[] {
  const days: HistoryDay[] = [];
  for (const entry of entries) {
    let group = days.at(-1);
    if (group?.day !== entry.day) {
      group = { day: entry.day, entries: [], spent: 0 };
      days.push(group);
    }
    group.entries.push(entry);
    if (entry.kind === 'out') group.spent += entry.row.amount;
  }
  return days;
}

export interface PocketSpending {
  pocketId: string;
  amount: number;
  /** Rincian per sub-pos; kosong bila tidak ada sub-pos yang dibelanjakan. */
  parts: { pocketId: string; amount: number }[];
}

/**
 * "Uangku habis ke mana?" sebuah periode: jumlah per pos tingkat atas, terbanyak dulu. Pos yang
 * sudah diarsipkan ikut, supaya jumlahnya selalu sama dengan total uang keluar.
 */
export function spendingByPocket(
  pockets: readonly Pick<FinancePocketRow, 'id' | 'parent_id'>[],
  expenses: readonly Pick<FinanceExpenseRow, 'pocket_id' | 'amount' | 'spent_at' | 'deleted_at'>[],
  period: FinancePeriod,
  timeZone: string,
): PocketSpending[] {
  const parentOf = new Map(pockets.map((p) => [p.id, p.parent_id]));
  const own = new Map<string, number>();
  for (const e of expenses) {
    if (e.deleted_at !== null) continue;
    const day = toLocalDay(e.spent_at, timeZone);
    if (day < period.start || day > period.end) continue;
    own.set(e.pocket_id, (own.get(e.pocket_id) ?? 0) + e.amount);
  }
  const most = (a: { pocketId: string; amount: number }, b: typeof a) =>
    b.amount - a.amount || a.pocketId.localeCompare(b.pocketId);
  const tops = new Map<string, PocketSpending>();
  for (const [pocketId, amount] of own) {
    const topId = parentOf.get(pocketId) ?? pocketId;
    const top = tops.get(topId) ?? { pocketId: topId, amount: 0, parts: [] };
    top.amount += amount;
    if (topId !== pocketId) top.parts.push({ pocketId, amount });
    tops.set(topId, top);
  }
  return [...tops.values()].map((t) => ({ ...t, parts: t.parts.sort(most) })).sort(most);
}
