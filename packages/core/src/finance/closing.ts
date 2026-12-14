/**
 * Penutupan periode (12 §4). Sisa setiap pos di akhir periode dicatat sebagai baris
 * `finance_transfers kind='rollover'` bertanggal awal periode berikutnya:
 * - `carry`  : ke pos yang sama (minus ikut, mengurangi jatah periode berikutnya)
 * - `to_goal`: sisa positif ke target; minus atau target sudah tidak ada → seperti `carry`
 * - `reset`  : ke sisa uang umum (kedua tujuan kosong)
 *
 * Baris ini **turunan** dari data: dihitung ulang setiap kali data berubah, lalu hanya yang
 * berbeda ditulis (`diffRollovers`). Id-nya UUID v5 dari (pos, periode) lewat naturalKey
 * repository, sehingga dua perangkat yang menutup periode yang sama menulis baris yang sama.
 * Sisa uang umum tidak disimpan: dibawa terus dari periode ke periode saat dihitung.
 */
import type { FinancePocketRow, FinanceTransferRow } from '../schemas';
import { toLocalDay } from '../time';
import { alignToPayday, periodBalances, type FinanceData } from './balance';
import { periodOf, previousPeriodStart, type FinancePeriod } from './period';

export type ClosingPocket = Pick<
  FinancePocketRow,
  'id' | 'parent_id' | 'is_archived' | 'deleted_at' | 'rollover' | 'rollover_goal_id'
>;

export type RolloverRow = Pick<
  FinanceTransferRow,
  'from_pocket_id' | 'to_pocket_id' | 'to_goal_id' | 'amount' | 'kind' | 'period_start' | 'note'
>;

export interface FinanceTimeline {
  current: FinancePeriod;
  /** Semua baris penutupan yang seharusnya ada sampai awal periode berjalan. */
  rollovers: RolloverRow[];
  /** Sisa uang umum yang terbawa ke periode berjalan. */
  generalCarried: number;
}

/** Batas pengaman: paling jauh 5 tahun sebelum periode berjalan. */
const MAX_PERIODS = 60;

function firstPeriodStart(data: FinanceData, payday: number, timeZone: string): string | null {
  const starts = [
    ...data.incomes.filter((i) => i.deleted_at === null).map((i) => i.period_start),
    ...data.expenses
      .filter((e) => e.deleted_at === null)
      .map((e) => periodOf(toLocalDay(e.spent_at, timeZone), payday).start),
  ];
  return starts.length === 0 ? null : starts.reduce((a, b) => (a < b ? a : b));
}

function closingRows(
  pockets: readonly ClosingPocket[],
  own: (id: string) => number | undefined,
  nextStart: string,
  activeGoalIds: ReadonlySet<string>,
): RolloverRow[] {
  const rows: RolloverRow[] = [];
  for (const pocket of pockets) {
    const amount = own(pocket.id);
    if (amount === undefined || amount === 0) continue;
    const base = {
      from_pocket_id: pocket.id,
      amount,
      kind: 'rollover' as const,
      period_start: nextStart,
      note: null,
    };
    if (pocket.rollover === 'reset') {
      rows.push({ ...base, to_pocket_id: null, to_goal_id: null });
    } else if (
      pocket.rollover === 'to_goal' &&
      amount > 0 &&
      pocket.rollover_goal_id !== null &&
      activeGoalIds.has(pocket.rollover_goal_id)
    ) {
      rows.push({ ...base, to_pocket_id: null, to_goal_id: pocket.rollover_goal_id });
    } else {
      rows.push({ ...base, to_pocket_id: pocket.id, to_goal_id: null });
    }
  }
  return rows;
}

export function financeTimeline(
  data: FinanceData & { pockets: readonly ClosingPocket[] },
  opts: { payday: number; today: string; timeZone: string; activeGoalIds: ReadonlySet<string> },
): FinanceTimeline {
  const current = periodOf(opts.today, opts.payday);
  data = alignToPayday(data, opts.payday);
  const first = firstPeriodStart(data, opts.payday, opts.timeZone);
  // Baris penutupan lama diganti hasil hitungan ulang; transfer manual tetap.
  const manual = data.transfers.filter((t) => t.kind !== 'rollover');
  const rollovers: RolloverRow[] = [];
  let generalCarried = 0;
  if (first === null || first >= current.start) return { current, rollovers, generalCarried };

  // Batas dihitung mundur dari periode berjalan: data yang lebih tua (mis. salah ketik tahun)
  // tidak boleh menghentikan hitungan sebelum sampai ke hari ini.
  let floor = current.start;
  for (let i = 0; i < MAX_PERIODS; i += 1) floor = previousPeriodStart(floor, opts.payday);
  let period = periodOf(first > floor ? first : floor, opts.payday);
  while (period.start < current.start) {
    const transfers = [...manual, ...rollovers.map((r) => ({ ...r, deleted_at: null }))];
    const balances = periodBalances({ ...data, transfers }, period, opts.timeZone, {
      generalCarried,
    });
    rollovers.push(
      ...closingRows(
        data.pockets,
        (id) => balances.pockets[id]?.own,
        period.next,
        opts.activeGoalIds,
      ),
    );
    generalCarried = balances.general;
    period = periodOf(period.next, opts.payday);
  }
  return { current, rollovers, generalCarried };
}

type ExistingRollover = RolloverRow & Pick<FinanceTransferRow, 'deleted_at'> & { id?: string };

/** Baris yang perlu ditulis (baru/berubah) dan baris lama yang sudah tidak berlaku. */
export function diffRollovers<T extends ExistingRollover>(
  desired: readonly RolloverRow[],
  existing: readonly T[],
): { upsert: RolloverRow[]; remove: T[] } {
  const key = (r: RolloverRow) => `${r.from_pocket_id ?? ''}|${r.period_start}`;
  const live = new Map(
    existing.filter((r) => r.kind === 'rollover' && r.deleted_at === null).map((r) => [key(r), r]),
  );
  const wanted = new Set(desired.map(key));
  const upsert = desired.filter((r) => {
    const old = live.get(key(r));
    return (
      !old ||
      old.amount !== r.amount ||
      old.to_pocket_id !== r.to_pocket_id ||
      old.to_goal_id !== r.to_goal_id
    );
  });
  const remove = [...live.entries()].filter(([k]) => !wanted.has(k)).map(([, r]) => r);
  return { upsert, remove };
}
