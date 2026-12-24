/**
 * Laporan Keuangan (12 §5): rencana vs realisasi per pos untuk beberapa periode terakhir,
 * tren, pos yang paling sering lewat batas, dan ekspor CSV pengeluaran.
 */
import type { FinanceExpenseRow } from '../schemas';
import { csvCell } from '../teamtrack/csv';
import { localTimeOf } from '../time';
import { periodBalances, type FinanceData } from './balance';
import { financeTimeline, type ClosingPocket } from './closing';
import { periodOf, previousPeriodStart, type FinancePeriod } from './period';

export interface PocketReport {
  /** Jatah + bawaan + transfer bersih. Pos induk memuat sub-posnya, sama seperti di halaman Keuangan. */
  plan: number;
  spent: number;
  remaining: number;
}

export interface FinanceReport {
  /** Lama → baru; periode berjalan di akhir. */
  periods: {
    period: FinancePeriod;
    income: number;
    spent: number;
    pockets: Record<string, PocketReport>;
  }[];
  /** Jumlah periode selesai dengan sisa minus, terbanyak dulu. */
  overruns: { pocketId: string; count: number }[];
}

export function financeReport(
  data: FinanceData & { pockets: readonly ClosingPocket[] },
  opts: {
    payday: number;
    today: string;
    timeZone: string;
    activeGoalIds: ReadonlySet<string>;
    periods: number;
  },
): FinanceReport {
  const timeline = financeTimeline(data, opts);
  const transfers = [
    ...data.transfers.filter((t) => t.kind !== 'rollover'),
    ...timeline.rollovers.map((r) => ({ ...r, deleted_at: null })),
  ];
  const withRollovers = { ...data, transfers };
  const hasData = (p: FinancePeriod) =>
    data.incomes.some((i) => i.deleted_at === null && i.period_start <= p.start) ||
    timeline.rollovers.some((r) => r.period_start <= p.start) ||
    data.expenses.some(
      (e) => e.deleted_at === null && localTimeOf(new Date(e.spent_at), opts.timeZone).day <= p.end,
    );

  const list: FinancePeriod[] = [];
  let period = timeline.current;
  for (let i = 0; i < opts.periods && hasData(period); i += 1) {
    list.unshift(period);
    period = periodOf(previousPeriodStart(period.start, opts.payday), opts.payday);
  }

  const counts = new Map<string, number>();
  const periods = list.map((p) => {
    const b = periodBalances(withRollovers, p, opts.timeZone);
    const pockets: Record<string, PocketReport> = {};
    for (const [id, x] of Object.entries(b.pockets)) {
      const children = data.pockets.flatMap((c) =>
        c.parent_id === id ? (b.pockets[c.id] ?? []) : [],
      );
      const family = [x, ...children];
      pockets[id] = {
        plan: family.reduce(
          (sum, f) => sum + f.allocated + f.carried + f.transferIn - f.transferOut,
          0,
        ),
        spent: family.reduce((sum, f) => sum + f.spent, 0),
        remaining: x.total,
      };
      // Lewat batas dihitung di pos yang belanja, supaya induknya tidak ikut terhitung lagi.
      if (p.start !== timeline.current.start && x.own < 0) {
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    }
    return { period: p, income: b.income, spent: b.spent, pockets };
  });

  const overruns = [...counts.entries()]
    .map(([pocketId, count]) => ({ pocketId, count }))
    .sort((a, b) => b.count - a.count || a.pocketId.localeCompare(b.pocketId));
  return { periods, overruns };
}

/** CSV pengeluaran (UTF-8 + BOM): waktu lokal, pos, nominal (rupiah bulat), catatan. */
export function expensesToCsv(
  expenses: readonly Pick<
    FinanceExpenseRow,
    'pocket_id' | 'amount' | 'spent_at' | 'note' | 'deleted_at'
  >[],
  options: { headers: readonly string[]; pocketName: (id: string) => string; timeZone: string },
): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const rows = [...expenses]
    .filter((e) => e.deleted_at === null)
    .sort((a, b) => a.spent_at.localeCompare(b.spent_at))
    .map((e) => {
      const local = localTimeOf(new Date(e.spent_at), options.timeZone);
      const when = `${local.day} ${pad(Math.floor(local.minutes / 60))}:${pad(local.minutes % 60)}`;
      return [when, options.pocketName(e.pocket_id), e.amount, e.note ?? ''];
    });
  return `\uFEFF${[options.headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}
