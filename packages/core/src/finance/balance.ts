/**
 * Sisa jatah per pos dalam satu periode (12 §2):
 * `jatah + bawaan periode lalu + transfer masuk − transfer keluar − pengeluaran`.
 *
 * Jatah induk di `allocation` sudah termasuk bagian anak-anaknya; bagian milik induk sendiri =
 * jatah induk − Σ jatah anak. `total` induk = miliknya + total anak-anaknya.
 * Pos yang dihapus/diarsipkan tidak ditampilkan; sisanya dilipat ke "sisa uang umum".
 */
import type {
  FinanceExpenseRow,
  FinanceIncomeRow,
  FinancePocketRow,
  FinanceTransferRow,
} from '../schemas';
import { toLocalDay } from '../time';
import { periodOf, type FinancePeriod } from './period';

export interface FinanceData {
  pockets: readonly Pick<FinancePocketRow, 'id' | 'parent_id' | 'is_archived' | 'deleted_at'>[];
  incomes: readonly Pick<
    FinanceIncomeRow,
    'amount' | 'allocation' | 'period_start' | 'deleted_at'
  >[];
  expenses: readonly Pick<FinanceExpenseRow, 'pocket_id' | 'amount' | 'spent_at' | 'deleted_at'>[];
  transfers: readonly Pick<
    FinanceTransferRow,
    | 'from_pocket_id'
    | 'to_pocket_id'
    | 'to_goal_id'
    | 'amount'
    | 'kind'
    | 'period_start'
    | 'deleted_at'
  >[];
}

/**
 * `period_start` disimpan memakai tanggal gajian saat dicatat. Setelah tanggal gajian diubah,
 * baris lama dipetakan ke periode (gajian baru) yang memuat tanggal itu, supaya tidak hilang dari
 * saldo. Baris penutupan (`rollover`) tidak disentuh: selalu dihitung ulang dari data.
 */
export function alignToPayday<T extends FinanceData>(data: T, payday: number): T {
  const align = <R extends { period_start: string }>(row: R): R => {
    const start = periodOf(row.period_start, payday).start;
    return start === row.period_start ? row : { ...row, period_start: start };
  };
  return {
    ...data,
    incomes: data.incomes.map(align),
    transfers: data.transfers.map((t) => (t.kind === 'rollover' ? t : align(t))),
  };
}

export interface PocketBalance {
  id: string;
  /** Jatah periode milik pos ini sendiri (tanpa bagian anak). */
  allocated: number;
  /** Bawaan dari penutupan periode lalu (bisa minus). */
  carried: number;
  transferIn: number;
  transferOut: number;
  spent: number;
  /** Sisa milik pos ini sendiri. */
  own: number;
  /** Sisa termasuk anak-anaknya. */
  total: number;
}

export interface PeriodBalances {
  /** Hanya pos aktif (tidak dihapus/diarsipkan). */
  pockets: Record<string, PocketBalance>;
  /** Sisa uang umum: bawaan + pemasukan tak teralokasi + penutupan `reset` + sisa pos nonaktif. */
  general: number;
  income: number;
  spent: number;
  /** Sisa uang periode ini = Σ total pos aktif tingkat atas + sisa umum. */
  remaining: number;
}

/** Σ jatah per pos dari semua pemasukan sebuah periode (untuk pemasukan kedua, 12 §3). */
export function periodAllocated(
  incomes: FinanceData['incomes'],
  periodStart: string,
): Record<string, number> {
  const sum: Record<string, number> = {};
  for (const income of incomes) {
    if (income.deleted_at !== null || income.period_start !== periodStart) continue;
    for (const [id, amount] of Object.entries(income.allocation)) sum[id] = (sum[id] ?? 0) + amount;
  }
  return sum;
}

export function periodBalances(
  data: FinanceData,
  period: FinancePeriod,
  timeZone: string,
  options: { generalCarried?: number } = {},
): PeriodBalances {
  const pockets = data.pockets;
  const parentOf = new Map(pockets.map((p) => [p.id, p.parent_id]));
  const children = new Map<string, string[]>();
  for (const p of pockets) {
    if (p.parent_id === null) continue;
    children.set(p.parent_id, [...(children.get(p.parent_id) ?? []), p.id]);
  }

  const zero = (id: string): PocketBalance => ({
    id,
    allocated: 0,
    carried: 0,
    transferIn: 0,
    transferOut: 0,
    spent: 0,
    own: 0,
    total: 0,
  });
  const all = new Map(pockets.map((p) => [p.id, zero(p.id)]));
  const get = (id: string) => {
    let b = all.get(id);
    if (!b) {
      b = zero(id);
      all.set(id, b);
    }
    return b;
  };

  let general = options.generalCarried ?? 0;
  let income = 0;
  const allocated = periodAllocated(data.incomes, period.start);
  for (const row of data.incomes) {
    if (row.deleted_at !== null || row.period_start !== period.start) continue;
    income += row.amount;
    const topLevel = Object.entries(row.allocation)
      .filter(([id]) => (parentOf.get(id) ?? null) === null)
      .reduce((sum, [, amount]) => sum + amount, 0);
    general += row.amount - topLevel;
  }
  for (const [id, amount] of Object.entries(allocated)) {
    const childSum = (children.get(id) ?? []).reduce((sum, c) => sum + (allocated[c] ?? 0), 0);
    get(id).allocated = amount - childSum;
  }

  for (const t of data.transfers) {
    if (t.deleted_at !== null || t.period_start !== period.start) continue;
    if (t.kind === 'rollover') {
      if (t.to_pocket_id !== null) get(t.to_pocket_id).carried += t.amount;
      else if (t.to_goal_id === null) general += t.amount;
      continue;
    }
    if (t.from_pocket_id !== null) get(t.from_pocket_id).transferOut += t.amount;
    if (t.to_pocket_id !== null) get(t.to_pocket_id).transferIn += t.amount;
  }

  let spent = 0;
  for (const e of data.expenses) {
    if (e.deleted_at !== null) continue;
    const day = toLocalDay(e.spent_at, timeZone);
    if (day < period.start || day > period.end) continue;
    get(e.pocket_id).spent += e.amount;
    spent += e.amount;
  }

  for (const b of all.values()) {
    b.own = b.allocated + b.carried + b.transferIn - b.transferOut - b.spent;
  }
  const active = new Set(
    pockets.filter((p) => p.deleted_at === null && !p.is_archived).map((p) => p.id),
  );
  // Total = milik sendiri + anak yang masih aktif. Sisa pos nonaktif (tanpa anaknya) masuk ke
  // sisa umum; anak aktif dari induk nonaktif dihitung sebagai pos tingkat atas.
  const totalOf = (id: string): number =>
    (all.get(id)?.own ?? 0) +
    (children.get(id) ?? []).filter((c) => active.has(c)).reduce((sum, c) => sum + totalOf(c), 0);
  const visible: Record<string, PocketBalance> = {};
  let remaining = 0;
  for (const b of all.values()) {
    b.total = totalOf(b.id);
    if (!active.has(b.id)) {
      general += b.own;
      continue;
    }
    visible[b.id] = b;
    const parent = parentOf.get(b.id) ?? null;
    if (parent === null || !active.has(parent)) remaining += b.total;
  }
  return { pockets: visible, general, income, spent, remaining: remaining + general };
}

/** Jatah harian: sisa ÷ hari tersisa, dibulatkan ke bawah per `roundTo`; tidak pernah minus. */
export function dailyAllowance(remaining: number, daysLeft: number, roundTo: number): number {
  if (remaining <= 0) return 0;
  const perDay = remaining / Math.max(1, daysLeft);
  return Math.floor(perDay / roundTo) * roundTo;
}

/** "Sisa setelah ini, ±Rp…/hari" atau peringatan lewat batas (12 §5). */
export function previewExpense(
  own: number,
  amount: number,
  daysLeft: number,
  roundTo: number,
): { after: number; perDay: number; over: boolean } {
  const after = own - amount;
  return { after, perDay: dailyAllowance(after, daysLeft, roundTo), over: after < 0 };
}

/** Terkumpul di sebuah target = Σ transfer masuk (manual + penutupan) yang tidak dihapus. */
export function goalSaved(goalId: string, transfers: FinanceData['transfers']): number {
  return transfers
    .filter((t) => t.deleted_at === null && t.to_goal_id === goalId)
    .reduce((sum, t) => sum + t.amount, 0);
}
