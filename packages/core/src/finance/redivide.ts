import type { FinanceIncomeRow } from '../schemas';
import { allocate, type AllocPocket } from './allocate';

type DividedIncome = Pick<
  FinanceIncomeRow,
  'id' | 'amount' | 'received_on' | 'created_at' | 'period_start' | 'deleted_at'
>;

/**
 * Bagi ulang semua uang masuk sebuah periode dengan aturan sekarang ("Bagi ulang bulan ini").
 * Urutannya mengikuti uangnya masuk, supaya jumlah tetap (cicilan, kos) hanya diisi sekali seperti
 * saat dicatat satu per satu. Hasilnya: id uang masuk → pembagian barunya.
 */
export function redividePeriod(
  incomes: readonly DividedIncome[],
  pockets: readonly AllocPocket[],
  periodStart: string,
): Map<string, Record<string, number>> {
  const rows = incomes
    .filter((i) => i.deleted_at === null && i.period_start === periodStart)
    .sort(
      (a, b) =>
        a.received_on.localeCompare(b.received_on) ||
        a.created_at.localeCompare(b.created_at) ||
        a.id.localeCompare(b.id),
    );
  const alreadyAllocated: Record<string, number> = {};
  const result = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const { allocation } = allocate(row.amount, pockets, { alreadyAllocated });
    result.set(row.id, allocation);
    for (const [id, amount] of Object.entries(allocation)) {
      alreadyAllocated[id] = (alreadyAllocated[id] ?? 0) + amount;
    }
  }
  return result;
}
