import { newId, periodOf, toLocalDay, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { TEST_USER } from './render-app';

/** Data awal untuk tes Keuangan: pos, uang masuk, uang keluar, dan target. */

const TZ = 'Asia/Jakarta';
const deps = () => ({ now: Date.now, newId, userId: () => TEST_USER });
export const today = () => toLocalDay(new Date(), TZ);

export const repoOf = <T extends SyncTableName>(db: LazyBreakerDb, table: T) =>
  createRepository(db, table, deps());

export async function enableFinance(db: LazyBreakerDb, finance: Record<string, unknown> = {}) {
  await repoOf(db, 'user_settings').update(TEST_USER, {
    finance: { enabled: true, payday: 25, salaryAmount: 8_000_000, ...finance },
  });
}

export const seedPocket = (
  db: LazyBreakerDb,
  name: string,
  extra: Partial<RowOf<'finance_pockets'>> = {},
) =>
  repoOf(db, 'finance_pockets').create({
    parent_id: null,
    name,
    color: 'blue',
    rule: 'percent',
    rule_value: 10_000,
    priority: 0,
    is_daily: true,
    due_day: null,
    rollover: 'carry',
    rollover_goal_id: null,
    is_archived: false,
    ...extra,
  });

export const seedIncome = (
  db: LazyBreakerDb,
  allocation: Record<string, number>,
  extra: Partial<RowOf<'finance_incomes'>> = {},
) =>
  repoOf(db, 'finance_incomes').create({
    amount: Object.values(allocation).reduce((sum, n) => sum + n, 0),
    received_on: today(),
    period_start: periodOf(extra.received_on ?? today(), 25).start,
    kind: 'other',
    note: null,
    allocation,
    ...extra,
  });

export const seedExpense = (
  db: LazyBreakerDb,
  pocketId: string,
  amount: number,
  extra: Partial<RowOf<'finance_expenses'>> = {},
) =>
  repoOf(db, 'finance_expenses').create({
    pocket_id: pocketId,
    amount,
    spent_at: new Date().toISOString(),
    note: null,
    ...extra,
  });

export const seedGoal = (
  db: LazyBreakerDb,
  name: string,
  extra: Partial<RowOf<'finance_goals'>> = {},
) =>
  repoOf(db, 'finance_goals').create({
    name,
    target_amount: 9_000_000,
    due_date: null,
    is_done: false,
    ...extra,
  });

export const live = async <T extends SyncTableName>(db: LazyBreakerDb, table: T) =>
  repoOf(db, table).list();
