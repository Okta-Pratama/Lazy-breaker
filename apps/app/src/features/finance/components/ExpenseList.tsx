import type { FinanceExpenseRow } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';

/** Baris pengeluaran; mengetuknya membuka formulir ubah (T2). */
export function ExpenseList({
  expenses,
  nameOf,
  when,
  back,
}: {
  expenses: readonly FinanceExpenseRow[];
  nameOf: (pocketId: string) => string;
  /** Keterangan waktu; kosong bila daftarnya sudah dikelompokkan per hari. */
  when?: (expense: FinanceExpenseRow) => string;
  back: string;
}) {
  const { t } = useTranslation();
  const state: BackState = { back };
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {expenses.map((e) => {
        const pocket = nameOf(e.pocket_id);
        const detail = [e.note ? pocket : null, when?.(e)].filter(Boolean).join(', ');
        return (
          <li key={e.id}>
            <Link
              to={`/finance/expense/${e.id}`}
              state={state}
              aria-label={t('finance.expenses.edit', {
                name: e.note ?? pocket,
                amount: formatRupiah(e.amount),
              })}
              className="flex min-h-14 items-center justify-between gap-4 px-4 py-2.5 text-sm transition-colors duration-150 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <span className="min-w-0">
                <span className="block wrap-break-word">{e.note ?? pocket}</span>
                {detail ? (
                  <span className="mt-0.5 block text-muted-foreground">{detail}</span>
                ) : null}
              </span>
              <span className="shrink-0 tabular-nums">{formatRupiah(e.amount)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
