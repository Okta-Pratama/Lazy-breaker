/**
 * Penutupan periode (12 §4). Sisa setiap pos di akhir periode dicatat sebagai baris
 * `finance_transfers kind='rollover'` bertanggal awal periode berikutnya:
 * - `carry`  : ke pos yang sama (minus ikut, mengurangi jatah periode berikutnya)
 * - `to_goal`: sisa positif ke target; minus atau target sudah tidak ada → seperti `carry`
 * - `reset`  : ke sisa uang umum (kedua tujuan kosong)
 *
 * Baris ini **turunan** dari data: jumlahnya dihitung ulang setiap kali data berubah, lalu hanya
 * yang berbeda ditulis (`diffRollovers`). Tujuannya tidak: periode yang sudah ditutup tetap memakai
 * tujuan yang tersimpan, supaya mengganti aturan sebuah pos tidak memindahkan uang bulan-bulan lalu. Id-nya UUID v5 dari (pos, periode) lewat naturalKey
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

export interface ClosingOptions {
  payday: number;
  today: string;
  timeZone: string;
  /** Target yang masih menerima sisa pos. */
  activeGoalIds: ReadonlySet<string>;
  /** Target yang uangnya sudah masuk dan tetap di sana (lihat `goalIds`). */
  keptGoalIds?: ReadonlySet<string>;
}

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

type Destination = Pick<ClosingPocket, 'rollover' | 'rollover_goal_id'>;

/** Ke mana sisa pos pergi: penutupan yang sudah tersimpan didahulukan, lalu aturan posnya sekarang. */
interface Destinations {
  closed: ReadonlyMap<string, Destination>;
  activeGoalIds: ReadonlySet<string>;
  keptGoalIds: ReadonlySet<string>;
}

const closingKey = (r: Pick<RolloverRow, 'from_pocket_id' | 'period_start'>) =>
  `${r.from_pocket_id ?? ''}|${r.period_start}`;

function closedDestinations(transfers: FinanceData['transfers']): Map<string, Destination> {
  return new Map(
    transfers
      .filter((t) => t.kind === 'rollover' && t.deleted_at === null)
      .map((t) => [
        closingKey(t),
        t.to_goal_id !== null
          ? { rollover: 'to_goal', rollover_goal_id: t.to_goal_id }
          : { rollover: t.to_pocket_id === null ? 'reset' : 'carry', rollover_goal_id: null },
      ]),
  );
}

function closingRows(
  pockets: readonly ClosingPocket[],
  own: (id: string) => number | undefined,
  nextStart: string,
  { closed, activeGoalIds, keptGoalIds }: Destinations,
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
    const old = closed.get(closingKey(base));
    const { rollover, rollover_goal_id: goalId } = old ?? pocket;
    if (rollover === 'reset') {
      rows.push({ ...base, to_pocket_id: null, to_goal_id: null });
    } else if (
      rollover === 'to_goal' &&
      amount > 0 &&
      goalId !== null &&
      (old ? keptGoalIds : activeGoalIds).has(goalId)
    ) {
      rows.push({ ...base, to_pocket_id: null, to_goal_id: goalId });
    } else {
      rows.push({ ...base, to_pocket_id: pocket.id, to_goal_id: null });
    }
  }
  return rows;
}

export function financeTimeline(
  data: FinanceData & { pockets: readonly ClosingPocket[] },
  opts: ClosingOptions,
): FinanceTimeline {
  const current = periodOf(opts.today, opts.payday);
  data = alignToPayday(data, opts.payday);
  const first = firstPeriodStart(data, opts.payday, opts.timeZone);
  // Baris penutupan lama diganti hasil hitungan ulang; transfer manual tetap.
  const manual = data.transfers.filter((t) => t.kind !== 'rollover');
  const destinations: Destinations = {
    closed: closedDestinations(data.transfers),
    activeGoalIds: opts.activeGoalIds,
    keptGoalIds: opts.keptGoalIds ?? opts.activeGoalIds,
  };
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
      ...closingRows(data.pockets, (id) => balances.pockets[id]?.own, period.next, destinations),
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
  const live = new Map(
    existing
      .filter((r) => r.kind === 'rollover' && r.deleted_at === null)
      .map((r) => [closingKey(r), r]),
  );
  const wanted = new Set(desired.map(closingKey));
  const upsert = desired.filter((r) => {
    const old = live.get(closingKey(r));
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
