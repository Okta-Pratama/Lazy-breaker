/**
 * Penghasilan tidak tetap (12 §12): tidak ada tanggal gajian, jadi laporan memakai bulan kalender
 * dan jatah harian selalu dihitung dari hari ini ke depan sebanyak `coverDays`.
 */
import type { FinanceExpenseRow, FinanceSettings } from '../schemas';
import { addDays, toLocalDay } from '../time';
import { daysLeftInPeriod } from './period';

/** Tanggal awal periode yang berlaku: tanggal gajian, atau tanggal 1 bila tidak tetap. */
export function periodPayday(settings: Pick<FinanceSettings, 'incomeType' | 'payday'>): number {
  return settings.incomeType === 'irregular' ? 1 : settings.payday;
}

/** Berapa hari uang yang ada harus cukup. */
export function daysToCover(
  settings: Pick<FinanceSettings, 'incomeType' | 'payday' | 'coverDays'>,
  today: string,
): number {
  return settings.incomeType === 'irregular'
    ? settings.coverDays
    : daysLeftInPeriod(today, settings.payday);
}

/** Pembagian awal (basis poin). Titik awal saja; pengguna bebas mengubahnya. */
export const IRREGULAR_SHARES = { needs: 6000, buffer: 2000, wants: 1000, charity: 1000 } as const;
export type IrregularShare = keyof typeof IRREGULAR_SHARES | 'capital';

/**
 * Modal disisihkan dari uang masuk sebelum pembagian lain. Sisanya dibagi menurut
 * `IRREGULAR_SHARES`, lalu ditulis sebagai persen dari seluruh uang masuk supaya tetap memakai
 * aturan persen yang sama (total tepat 100%).
 */
export function irregularShares(capital: number): { key: IrregularShare; value: number }[] {
  if (!Number.isInteger(capital) || capital < 0 || capital >= 10_000) {
    throw new RangeError(`Bagian modal harus 0–9999 basis poin, bukan ${capital}`);
  }
  const rest = 10_000 - capital;
  const scale = (value: number) => Math.floor((value * rest) / 10_000);
  const others = (['buffer', 'wants', 'charity'] as const).map((key) => ({
    key,
    value: scale(IRREGULAR_SHARES[key]),
  }));
  const needs = rest - others.reduce((sum, o) => sum + o.value, 0);
  return [
    ...(capital > 0 ? [{ key: 'capital' as const, value: capital }] : []),
    { key: 'needs', value: needs },
    ...others,
  ];
}

const LOOKBACK_DAYS = 30;
/** Baru mulai mencatat: jangan menganggap belanja satu hari sebagai kebiasaan harian. */
const MIN_DAYS = 7;

/** Rata-rata pengeluaran per hari di pos-pos itu selama 30 hari terakhir. */
export function averageDailySpend(
  expenses: readonly Pick<FinanceExpenseRow, 'pocket_id' | 'amount' | 'spent_at' | 'deleted_at'>[],
  pocketIds: ReadonlySet<string>,
  today: string,
  timeZone: string,
): number {
  const from = addDays(today, -(LOOKBACK_DAYS - 1));
  let total = 0;
  let first: string | null = null;
  for (const e of expenses) {
    if (e.deleted_at !== null || !pocketIds.has(e.pocket_id)) continue;
    const day = toLocalDay(e.spent_at, timeZone);
    if (day < from || day > today) continue;
    total += e.amount;
    if (first === null || day < first) first = day;
  }
  if (first === null) return 0;
  let days = 1;
  for (let day = first; day < today; day = addDays(day, 1)) days += 1;
  return total / Math.max(MIN_DAYS, days);
}

/** Dibulatkan ke angka yang enak dibaca, tanpa menghabiskan pilihan untuk nominal kecil. */
const stepFor = (amount: number) =>
  amount >= 200_000 ? 50_000 : amount >= 20_000 ? 10_000 : 1_000;
const roundDown = (amount: number) => {
  const step = stepFor(amount);
  return Math.floor(amount / step) * step;
};

/**
 * Tawaran memakai simpanan bulan sepi. `null` bila uang harian masih cukup untuk seperempat masa
 * yang ditutup menurut kebiasaan belanja, atau simpanannya kosong. Tidak pernah memindahkan sendiri.
 */
export function bufferOffer(input: {
  /** Sisa pos harian. */
  remaining: number;
  /** Sisa simpanan. */
  buffer: number;
  dailySpend: number;
  coverDays: number;
}): { amounts: number[] } | null {
  const { remaining, buffer, dailySpend, coverDays } = input;
  if (buffer <= 0) return null;
  const thin = remaining <= 0 || remaining < dailySpend * Math.ceil(coverDays / 4);
  if (!thin) return null;
  const need = Math.max(dailySpend * coverDays - remaining, -remaining);
  // Belum ada kebiasaan belanja yang bisa dihitung: seluruh simpanan jadi batasnya.
  const full = roundDown(Math.min(buffer, need > 0 ? need : buffer));
  if (full <= 0) return { amounts: [buffer] };
  const half = roundDown(full / 2);
  return { amounts: half > 0 && half < full ? [half, full] : [full] };
}
