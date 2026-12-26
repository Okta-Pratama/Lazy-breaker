import type { FinanceReport } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatPeriod, formatRupiah } from '../lib/format';

/**
 * Beberapa bulan terakhir pada satu skala. Bahasanya sama dengan garis ukur: pudar = uang masuk,
 * pekat = yang keluar, merah = keluar lebih banyak dari yang masuk. Angkanya tertulis di tiap baris,
 * jadi gambarnya tidak dibaca pembaca layar.
 */
export function MonthBars({ periods }: { periods: FinanceReport['periods'] }) {
  const { t, i18n } = useTranslation();
  const most = Math.max(1, ...periods.flatMap((p) => [p.income, p.spent]));
  const width = (amount: number) => `${(amount / most) * 100}%`;
  return (
    <ul className="divide-y border-t text-sm">
      {[...periods].reverse().map((p) => (
        <li key={p.period.start} className="py-3">
          <div className="flex flex-wrap justify-between gap-x-4">
            <span className="font-medium">{formatPeriod(p.period, i18n.language)}</span>
            <span className="tabular-nums">
              {t('finance.history.out', { amount: formatRupiah(p.spent) })}
            </span>
          </div>
          <div aria-hidden="true" className="relative mt-2 h-3">
            <div
              className="absolute inset-y-0 left-0 rounded-xs bg-tick-off"
              style={{ width: width(p.income) }}
            />
            <div
              className={cn(
                'absolute inset-y-[3px] left-0 rounded-xs',
                p.spent > p.income ? 'bg-destructive' : 'bg-tick',
              )}
              style={{ width: width(p.spent) }}
            />
          </div>
          <p className="mt-2 text-muted-foreground tabular-nums">
            {t('finance.history.in', { amount: formatRupiah(p.income) })}
          </p>
        </li>
      ))}
    </ul>
  );
}
