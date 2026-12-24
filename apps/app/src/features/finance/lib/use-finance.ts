import {
  dailyAllowance,
  daysToCover,
  alignToPayday,
  financeTimeline,
  goalSaved,
  periodBalances,
  periodPayday,
  toLocalDay,
  type FinanceGoalRow,
  type FinanceIncomeRow,
  type FinancePeriod,
  type FinancePocketRow,
  type FinanceSettings,
  type FinanceTimeline,
  type FinanceExpenseRow,
  type FinanceTransferRow,
  type PeriodBalances,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { useNow } from '@/features/productivity';
import { useFinanceSettings } from './settings';

export interface FinanceRows {
  pockets: FinancePocketRow[];
  incomes: FinanceIncomeRow[];
  expenses: FinanceExpenseRow[];
  transfers: FinanceTransferRow[];
  goals: FinanceGoalRow[];
}

/** Semua baris Keuangan milik pengguna ini (termasuk yang dihapus; perhitungan menyaringnya). */
export function useFinanceRows(): FinanceRows | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const mine = <T extends { user_id: string }>(rows: T[]) =>
      rows.filter((r) => r.user_id === userId);
    const [pockets, incomes, expenses, transfers, goals] = await Promise.all([
      db.rows('finance_pockets').toArray(),
      db.rows('finance_incomes').toArray(),
      db.rows('finance_expenses').toArray(),
      db.rows('finance_transfers').toArray(),
      db.rows('finance_goals').toArray(),
    ]);
    return {
      pockets: mine(pockets),
      incomes: mine(incomes),
      expenses: mine(expenses),
      transfers: mine(transfers),
      goals: mine(goals),
    };
  }, [db, userId]);
}

export interface FinanceState {
  settings: FinanceSettings;
  rows: FinanceRows;
  timeZone: string;
  today: string;
  /** Tanggal awal periode yang berlaku (tanggal 1 bila penghasilan tidak tetap). */
  payday: number;
  period: FinancePeriod;
  /** Berapa hari uangnya harus cukup: sampai gajian, atau pilihan pengguna. */
  daysLeft: number;
  /** Penutupan periode yang seharusnya ada (ditulis oleh FinanceSync). */
  timeline: FinanceTimeline;
  balances: PeriodBalances;
  /** Pos aktif, urut tingkat atas lalu anak, menurut prioritas. */
  activePockets: FinancePocketRow[];
  daily: DailyMoney;
  /** Pos Simpanan bulan sepi; hanya untuk penghasilan tidak tetap. */
  buffer: FinancePocketRow | undefined;
  goals: { goal: FinanceGoalRow; saved: number }[];
}

/** Uang untuk belanja sehari-hari (pos yang ditandai harian). */
export interface DailyMoney {
  /** Pos harian teratas: anak harian di bawah induk harian sudah termasuk induknya. */
  pockets: FinancePocketRow[];
  /** Pos harian beserta sub-posnya, untuk menghitung kebiasaan belanja. */
  spendIds: ReadonlySet<string>;
  remaining: number;
  /** Aman dipakai per hari. */
  perDay: number;
}

const MINUTE = 60_000;

export const isActivePocket = (p: FinancePocketRow) => p.deleted_at === null && !p.is_archived;

export function sortPockets(pockets: readonly FinancePocketRow[]): FinancePocketRow[] {
  const order = (a: FinancePocketRow, b: FinancePocketRow) =>
    a.priority - b.priority || a.name.localeCompare(b.name);
  const top = pockets.filter((p) => p.parent_id === null).sort(order);
  return top.flatMap((parent) => [
    parent,
    ...pockets.filter((p) => p.parent_id === parent.id).sort(order),
  ]);
}

function dailyMoney(
  active: readonly FinancePocketRow[],
  balances: PeriodBalances,
  days: number,
  roundTo: number,
): DailyMoney {
  const ids = new Set(active.filter((p) => p.is_daily).map((p) => p.id));
  const pockets = active.filter(
    (p) => p.is_daily && (p.parent_id === null || !ids.has(p.parent_id)),
  );
  const totals = pockets.map((p) => balances.pockets[p.id]?.total ?? 0);
  return {
    pockets,
    spendIds: new Set(
      active.filter((p) => ids.has(p.id) || ids.has(p.parent_id ?? '')).map((p) => p.id),
    ),
    remaining: totals.reduce((sum, n) => sum + n, 0),
    perDay: totals.reduce((sum, n) => sum + dailyAllowance(n, days, roundTo), 0),
  };
}

/**
 * Keadaan Keuangan periode berjalan. Penutupan periode dihitung di sini dari data (bukan dibaca
 * dari baris tersimpan), jadi tampilan sudah benar sebelum FinanceSync menulisnya.
 */
export function computeFinance(
  settings: FinanceSettings,
  rows: FinanceRows,
  timeZone: string,
  now: Date,
): FinanceState {
  const today = toLocalDay(now, timeZone);
  // Baris lama dipetakan ke periode tanggal gajian sekarang (tanggal gajian bisa diubah).
  const payday = periodPayday(settings);
  rows = alignToPayday(rows, payday);
  const activeGoals = rows.goals.filter((g) => g.deleted_at === null);
  const timeline = financeTimeline(rows, {
    payday,
    today,
    timeZone,
    activeGoalIds: new Set(activeGoals.map((g) => g.id)),
  });
  const transfers = [
    ...rows.transfers.filter((t) => t.kind !== 'rollover'),
    ...timeline.rollovers.map((r) => ({ ...r, deleted_at: null })),
  ];
  const balances = periodBalances({ ...rows, transfers }, timeline.current, timeZone, {
    generalCarried: timeline.generalCarried,
  });
  const daysLeft = daysToCover(settings, today);
  const activePockets = sortPockets(rows.pockets.filter(isActivePocket));
  return {
    settings,
    rows,
    timeZone,
    today,
    payday,
    period: timeline.current,
    daysLeft,
    timeline,
    balances,
    activePockets,
    daily: dailyMoney(activePockets, balances, daysLeft, settings.dailyRoundTo),
    buffer:
      settings.incomeType === 'irregular'
        ? activePockets.find((p) => p.id === settings.bufferPocketId)
        : undefined,
    goals: activeGoals.map((goal) => ({ goal, saved: goalSaved(goal.id, transfers) })),
  };
}

export function useFinance(): FinanceState | undefined {
  const settings = useFinanceSettings();
  const rows = useFinanceRows();
  const profile = useProfile();
  const now = useNow(MINUTE);
  const timeZone = profile?.timezone ?? 'Asia/Jakarta';
  return useMemo(
    () =>
      settings && rows && profile !== undefined
        ? computeFinance(settings, rows, timeZone, new Date(now))
        : undefined,
    [settings, rows, profile, timeZone, now],
  );
}
