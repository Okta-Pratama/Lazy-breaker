import {
  daysLeftInPeriod,
  alignToPayday,
  financeTimeline,
  goalSaved,
  periodBalances,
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
  period: FinancePeriod;
  daysLeft: number;
  /** Penutupan periode yang seharusnya ada (ditulis oleh FinanceSync). */
  timeline: FinanceTimeline;
  balances: PeriodBalances;
  /** Pos aktif, urut tingkat atas lalu anak, menurut prioritas. */
  activePockets: FinancePocketRow[];
  goals: { goal: FinanceGoalRow; saved: number }[];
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
  rows = alignToPayday(rows, settings.payday);
  const activeGoals = rows.goals.filter((g) => g.deleted_at === null);
  const timeline = financeTimeline(rows, {
    payday: settings.payday,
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
  return {
    settings,
    rows,
    timeZone,
    today,
    period: timeline.current,
    daysLeft: daysLeftInPeriod(today, settings.payday),
    timeline,
    balances,
    activePockets: sortPockets(rows.pockets.filter(isActivePocket)),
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
