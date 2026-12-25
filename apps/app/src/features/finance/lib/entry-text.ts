import { periodOf, type HistoryEntry } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatPeriod, formatRupiah } from './format';
import { pocketName } from './pockets';
import type { FinanceState } from './use-finance';

export interface EntryText {
  title: string;
  /** Pelengkap judul: posnya, atau dari mana uangnya. */
  about: string | null;
  amount: string;
}

/** Tujuan sebuah pemindahan; target yang sudah dihapus tetap perlu nama. */
export const moveTarget = (
  state: FinanceState,
  row: { to_goal_id: string | null; to_pocket_id: string | null },
) =>
  row.to_goal_id === null
    ? pocketName(state.rows, row.to_pocket_id)
    : (state.rows.goals.find((g) => g.id === row.to_goal_id)?.name ?? '—');

/** Satu baris Riwayat dalam kata-kata; uang keluar minus dan uang masuk plus. */
export function entryText(
  entry: HistoryEntry,
  state: FinanceState,
  t: TFunction,
  locale: string,
): EntryText {
  if (entry.kind === 'out') {
    const pocket = pocketName(state.rows, entry.row.pocket_id);
    return {
      title: entry.row.note ?? pocket,
      about: entry.row.note ? pocket : null,
      amount: formatRupiah(-entry.row.amount),
    };
  }
  if (entry.kind === 'in') {
    const { note, kind, amount, received_on, period_start } = entry.row;
    const label = t(`finance.income.${kind}`);
    const own = periodOf(received_on, state.payday).start;
    // Gaji yang cair lebih awal terhitung untuk bulan berikutnya; tanpa ini terlihat hilang.
    const forLater =
      period_start === own
        ? null
        : t('finance.history.forPeriod', {
            period: formatPeriod(periodOf(period_start, state.payday), locale),
          });
    return {
      title: note ?? label,
      about: [note ? label : null, forLater].filter(Boolean).join(', ') || null,
      amount: `+${formatRupiah(amount)}`,
    };
  }
  return {
    title: t('finance.history.moveTo', { name: moveTarget(state, entry.row) }),
    about: t('finance.history.moveFrom', {
      name: pocketName(state.rows, entry.row.from_pocket_id),
    }),
    amount: formatRupiah(entry.row.amount),
  };
}
