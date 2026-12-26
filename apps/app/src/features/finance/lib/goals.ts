import type { FinanceGoal } from './use-finance';

/** Yang tanggalnya paling dekat dulu; tanpa tanggal di bawah. */
export const sortGoals = (goals: readonly FinanceGoal[]) =>
  [...goals].sort(
    (a, b) =>
      (a.goal.due_date ?? '9999').localeCompare(b.goal.due_date ?? '9999') ||
      a.goal.created_at.localeCompare(b.goal.created_at),
  );
