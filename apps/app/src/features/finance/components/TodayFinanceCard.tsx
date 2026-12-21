import { dailyAllowance } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { Plus, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Kartu Hari Ini (12 §6): sisa jatah hari ini dari pos harian + tombol catat cepat. */
export function TodayFinanceCard() {
  const { t } = useTranslation();
  const state = useFinance();
  if (!state?.settings.enabled) return null;
  const dailyIds = new Set(state.activePockets.filter((p) => p.is_daily).map((p) => p.id));
  // Total induk sudah memuat anaknya: anak harian di bawah induk harian tidak dihitung dua kali.
  const daily = state.activePockets.filter(
    (p) => p.is_daily && (p.parent_id === null || !dailyIds.has(p.parent_id)),
  );
  const today = daily.reduce(
    (sum, p) =>
      sum +
      dailyAllowance(
        state.balances.pockets[p.id]?.total ?? 0,
        state.daysLeft,
        state.settings.dailyRoundTo,
      ),
    0,
  );
  return (
    <section aria-labelledby="today-finance-title" className="mt-6">
      <h2 id="today-finance-title" className="text-[17px] font-semibold tracking-tight">
        {t('finance.today.title')}
      </h2>
      <div className="mt-2 rounded-lg border bg-card p-4">
        <Link
          to="/finance"
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Wallet aria-hidden="true" className="size-5 text-muted-foreground" strokeWidth={1.75} />
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold tabular-nums">
              {daily.length > 0 ? formatRupiah(today) : formatRupiah(state.balances.remaining)}
            </span>
            <span className="block text-xs text-muted-foreground">
              {daily.length > 0
                ? t('finance.today.daily', { names: daily.map((p) => p.name).join(', ') })
                : t('finance.today.remaining', { count: state.daysLeft })}
            </span>
          </span>
        </Link>
        <Button asChild size="sm" variant="outline" className="mt-3 w-full">
          <Link to="/finance/expense/new">
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('finance.expense.cta')}
          </Link>
        </Button>
      </div>
    </section>
  );
}
