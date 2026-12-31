import { dailyAllowance, type FinancePocketRow, type PocketBalance } from '@lazy-breaker/core';
import type { FinanceRows, FinanceState } from './use-finance';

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

/** Termasuk pos yang sudah diarsipkan: catatan lamanya tetap perlu nama. */
export const pocketName = (rows: Pick<FinanceRows, 'pockets'>, id: string | null) =>
  rows.pockets.find((p) => p.id === id)?.name ?? '—';

/** Uang yang tersedia untuk pos itu: jatah, bawaan bulan lalu, dan yang dipindahkan. */
export const planOf = (b: PocketBalance) => b.allocated + b.carried + b.transferIn - b.transferOut;

export interface PocketTotals {
  children: FinancePocketRow[];
  plan: number;
  spent: number;
  remaining: number;
}

/** Angka sebuah pos beserta sub-posnya. */
export function pocketTotals(state: FinanceState, pocket: FinancePocketRow): PocketTotals {
  const children = state.activePockets.filter((p) => p.parent_id === pocket.id);
  const family = [pocket, ...children].flatMap((p) => state.balances.pockets[p.id] ?? []);
  return {
    children,
    plan: family.reduce((sum, b) => sum + planOf(b), 0),
    spent: family.reduce((sum, b) => sum + b.spent, 0),
    remaining: state.balances.pockets[pocket.id]?.total ?? 0,
  };
}

export interface SpendOption {
  pocket: FinancePocketRow;
  own: number;
  /** Jatahnya periode ini, untuk tinggi koin di toplesnya. */
  plan: number;
  /** Uang pos induk yang belum terbagi ke sub-posnya. */
  rest: boolean;
}

/**
 * Pos yang bisa dibelanjakan. Pos induk ikut hanya bila masih ada uang yang tidak terbagi ke
 * sub-posnya; tanpa ini uang itu tidak pernah bisa dicatat keluar. `keepId`: pos sebuah catatan lama,
 * tetap ditawarkan walau sudah diarsipkan.
 */
export function spendOptions(state: FinanceState, keepId: string | null = null): SpendOption[] {
  const active = state.activePockets;
  const options = active.flatMap((pocket) => {
    const balance = state.balances.pockets[pocket.id];
    const own = balance?.own ?? 0;
    const plan = balance ? planOf(balance) : 0;
    const rest = active.some((c) => c.parent_id === pocket.id);
    return !rest || own > 0 || pocket.id === keepId ? [{ pocket, own, plan, rest }] : [];
  });
  const kept = state.rows.pockets.find((p) => p.id === keepId && !active.includes(p));
  return kept ? [...options, { pocket: kept, own: 0, plan: 0, rest: false }] : options;
}

/** "Aman dipakai per hari" sesudah uang pindah dari `from` ke `to` (pos atau target). */
export function perDayAfterMove(
  state: FinanceState,
  move: { from: string; to: string; amount: number },
): number {
  const inside = (id: string, top: string) =>
    id === top || state.activePockets.some((p) => p.id === id && p.parent_id === top);
  return state.daily.pockets.reduce((sum, p) => {
    const change =
      (inside(move.to, p.id) ? move.amount : 0) - (inside(move.from, p.id) ? move.amount : 0);
    const total = (state.balances.pockets[p.id]?.total ?? 0) + change;
    return sum + dailyAllowance(total, state.daysLeft, state.settings.dailyRoundTo);
  }, 0);
}
