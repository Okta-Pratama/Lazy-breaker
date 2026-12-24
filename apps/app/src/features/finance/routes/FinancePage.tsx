import { toLocalDay } from '@lazy-breaker/core';
import { Button, cn, Skeleton } from '@lazy-breaker/ui';
import { ChartColumn, ListChecks, Minus, Plus, Settings2, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { BufferOffer } from '../components/BufferOffer';
import { ExpenseList } from '../components/ExpenseList';
import { PeriodLabel } from '../components/PeriodLabel';
import { PocketList } from '../components/PocketList';
import { SalaryPrompt } from '../components/SalaryPrompt';
import { SetupForm } from '../components/SetupForm';
import { formatDay, formatRupiah } from '../lib/format';
import { useFinance, useFinanceRows } from '../lib/use-finance';

const RECENT = 3;

/** Keuangan (12 §5, §12): aman dipakai per hari, sisa uang, pos, lalu uang keluar terakhir. */
export function Component() {
  const { t, i18n } = useTranslation();
  const state = useFinance();
  const rows = useFinanceRows();

  if (!state || !rows) {
    return (
      <div className={PAGE_CLASS}>
        <PageHeader title={t('finance.title')} />
        <Skeleton className="mt-5 h-40 w-full" />
      </div>
    );
  }
  if (!state.settings.enabled) {
    return (
      <div className={PAGE_CLASS}>
        <PageHeader title={t('finance.title')} description={t('finance.subtitle')} />
        <div className="max-w-2xl">
          <SetupForm rows={rows} />
        </div>
      </div>
    );
  }

  const { balances, daily } = state;
  const fixed = state.settings.incomeType === 'fixed';
  const back: BackState = { back: '/finance' };
  const recent = state.rows.expenses
    .filter((e) => e.deleted_at === null)
    .sort((a, b) => b.spent_at.localeCompare(a.spent_at))
    .slice(0, RECENT);
  const links = [
    { to: '/finance/rules', icon: ListChecks, label: t('finance.nav.rules') },
    { to: '/finance/goals', icon: Target, label: t('finance.nav.goals') },
    { to: '/finance/report', icon: ChartColumn, label: t('finance.nav.report') },
  ];
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        title={t('finance.title')}
        description={<PeriodLabel period={state.period} daysLeft={fixed ? state.daysLeft : null} />}
        actions={
          <Button asChild variant="ghost" size="icon">
            <Link to="/settings/finance" state={back} aria-label={t('finance.settings.open')}>
              <Settings2 aria-hidden="true" strokeWidth={1.75} />
            </Link>
          </Button>
        }
      />
      <SalaryPrompt state={state} />
      <section aria-labelledby="finance-daily" className="mt-5 rounded-lg border bg-card p-5">
        <h2 id="finance-daily" className="text-sm text-muted-foreground">
          {t(daily.pockets.length > 0 ? 'finance.home.safe' : 'finance.home.remaining')}
        </h2>
        <p
          className={cn(
            'mt-1 text-2xl font-semibold tabular-nums',
            daily.pockets.length === 0 && balances.remaining < 0 && 'text-destructive',
          )}
        >
          {formatRupiah(daily.pockets.length > 0 ? daily.perDay : balances.remaining)}
        </p>
        {daily.pockets.length > 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {t(fixed ? 'finance.home.safeUntilPayday' : 'finance.home.safeCover', {
              names: daily.pockets.map((p) => p.name).join(', '),
              count: state.daysLeft,
            })}
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
          <Button asChild className="px-3 sm:px-5">
            <Link to="/finance/expense/new">
              <Minus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.home.out')}
            </Link>
          </Button>
          <Button asChild variant="outline" className="px-3 sm:px-5">
            <Link to="/finance/income">
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.home.in')}
            </Link>
          </Button>
        </div>
      </section>
      <BufferOffer state={state} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-start">
        <section aria-labelledby="finance-remaining">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="finance-remaining" className="text-base font-semibold tracking-tight">
              {t('finance.home.remaining')}
            </h2>
            <p className={cn('tabular-nums', balances.remaining < 0 && 'text-destructive')}>
              {formatRupiah(balances.remaining)}
            </p>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {balances.income === 0
              ? t('finance.home.noIncome')
              : t('finance.home.incomeSpent', {
                  income: formatRupiah(balances.income),
                  spent: formatRupiah(balances.spent),
                })}
            {balances.general !== 0
              ? `, ${t('finance.home.general', { amount: formatRupiah(balances.general) })}`
              : ''}
          </p>
          <PocketList state={state} />
        </section>

        <div className="flex flex-col gap-8">
          {recent.length > 0 ? (
            <section aria-labelledby="finance-recent">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 id="finance-recent" className="text-base font-semibold tracking-tight">
                  {t('finance.expenses.recent')}
                </h2>
                <Link
                  to="/finance/expenses"
                  className="text-sm font-medium underline-offset-4 hover:underline"
                >
                  {t('finance.expenses.all')}
                </Link>
              </div>
              <ExpenseList
                expenses={recent}
                nameOf={(id) => state.rows.pockets.find((p) => p.id === id)?.name ?? '—'}
                when={(e) => formatDay(toLocalDay(e.spent_at, state.timeZone), i18n.language)}
                back="/finance"
              />
            </section>
          ) : null}
          <nav
            aria-label={t('finance.nav.label')}
            className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1"
          >
            {links.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className="flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 py-2 text-sm font-medium transition-colors duration-200 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                  strokeWidth={1.75}
                />
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <p className="mt-8 text-sm text-muted-foreground">{t('finance.disclaimer')}</p>
    </div>
  );
}
