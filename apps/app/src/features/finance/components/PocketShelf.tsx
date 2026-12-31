import type { FinancePocketRow } from '@lazy-breaker/core';
import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatPercent, formatRupiah } from '../lib/format';
import { pocketTotals } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';
import { MoneyJar } from './MoneyJar';

const tops = (state: FinanceState) => state.activePockets.filter((p) => p.parent_id === null);

/**
 * Rak toples: satu per pos, dengan sisanya (12 §5, About #266). Sub-pos ada di lembar posnya; hanya
 * yang lewat batas ditulis di sini, supaya tidak tersembunyi di balik toples yang masih berisi.
 */
export function PocketShelf({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const { general } = state.balances;
  return (
    <>
      <ul className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-y-7 overflow-x-clip lg:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
        {tops(state).map((pocket) => (
          <PocketJar key={pocket.id} pocket={pocket} state={state} />
        ))}
      </ul>
      {general === 0 ? null : (
        <p className="mt-6 flex flex-wrap justify-between gap-x-4 border-t pt-3 text-sm">
          <span>{t('finance.home.general')}</span>
          <span className={cn('font-medium tabular-nums', general < 0 && 'text-destructive')}>
            {general < 0
              ? t('finance.home.over', { amount: formatRupiah(-general) })
              : formatRupiah(general)}
          </span>
        </p>
      )}
    </>
  );
}

function PocketJar({ pocket, state }: { pocket: FinancePocketRow; state: FinanceState }) {
  const { t } = useTranslation();
  const { children, plan, spent, remaining } = pocketTotals(state, pocket);
  const over = remaining < 0;
  const short = children.filter((c) => (state.balances.pockets[c.id]?.total ?? 0) < 0);
  const due = pocket.due_day !== null && remaining > 0;
  const note = due
    ? t('finance.home.dueDay', { day: pocket.due_day })
    : pocket.id === state.buffer?.id && spent === 0
      ? t('finance.buffer.note')
      : spent === 0
        ? t('finance.home.unused')
        : t('finance.home.of', { amount: formatRupiah(plan) });
  return (
    <li className="group relative text-center">
      <MoneyJar
        remaining={remaining}
        plan={plan}
        className="mx-auto block w-22 max-w-[78%] lg:w-28"
      />
      {/* Papan raknya terus sampai tepi kanan walau baris terakhir tidak penuh. */}
      <div
        aria-hidden="true"
        className="relative h-1.5 bg-sky-soft group-last:after:absolute group-last:after:left-full group-last:after:h-full group-last:after:w-screen group-last:after:bg-sky-soft"
      />
      <div className="px-1 pt-3 text-sm">
        <Link
          to={`?pocket=${pocket.id}`}
          preventScrollReset
          className={cn('wrap-break-word', ROW_LINK_CLASS)}
        >
          {pocket.name}
        </Link>
        <p className={cn('font-semibold text-balance tabular-nums', over && 'text-destructive')}>
          {over
            ? t('finance.home.over', { amount: formatRupiah(-remaining) })
            : formatRupiah(remaining)}
        </p>
        {/* Di HP cukup nama dan sisanya; tanggal bayar tetap tampil karena perlu diingat. */}
        <p className={cn('text-balance text-muted-foreground', !due && 'max-sm:hidden')}>{note}</p>
        {short.map((child) => (
          <Link
            key={child.id}
            to={`?pocket=${child.id}`}
            preventScrollReset
            className="relative z-10 mt-0.5 block rounded-sm text-balance text-destructive outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('finance.home.childOver', {
              name: child.name,
              amount: formatRupiah(-(state.balances.pockets[child.id]?.total ?? 0)),
            })}
          </Link>
        ))}
      </div>
    </li>
  );
}

/** Sebelum ada uang masuk: pembagiannya, bukan sederet Rp0. */
export function SharesPreview({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const share = (p: FinancePocketRow) =>
    p.rule === 'percent'
      ? formatPercent(p.rule_value)
      : p.rule === 'fixed'
        ? formatRupiah(p.rule_value)
        : t('finance.rules.remainder');
  return (
    <ul className="divide-y border-t text-sm">
      {tops(state).map((pocket) => {
        const children = state.activePockets.filter((p) => p.parent_id === pocket.id);
        return (
          <li key={pocket.id} className="flex justify-between gap-4 py-3">
            <span className="min-w-0">
              <span className="block font-medium wrap-break-word">{pocket.name}</span>
              {children.length > 0 ? (
                <span className="mt-1 block text-muted-foreground">
                  {children.map((c) => c.name).join(', ')}
                </span>
              ) : null}
            </span>
            <span className="tabular-nums">{share(pocket)}</span>
          </li>
        );
      })}
    </ul>
  );
}
