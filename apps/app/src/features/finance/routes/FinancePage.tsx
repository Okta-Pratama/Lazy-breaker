import { Button, Skeleton } from '@lazy-breaker/ui';
import { ChartColumn, Plus, Settings2, Target, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { AllocationBar } from '../components/AllocationBar';
import { PeriodLabel } from '../components/PeriodLabel';
import { PocketList } from '../components/PocketList';
import { SalaryPrompt } from '../components/SalaryPrompt';
import { SetupForm } from '../components/SetupForm';
import { formatRupiah } from '../lib/format';
import { useFinance, useFinanceRows } from '../lib/use-finance';

/** Keuangan (12 §5): sisa uang bulan ini, bar alokasi, daftar pos. */
export function Component() {
  const { t } = useTranslation();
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

  const { balances } = state;
  const links = [
    { to: '/finance/income', icon: Wallet, label: t('finance.nav.income') },
    { to: '/finance/rules', icon: Settings2, label: t('finance.nav.rules') },
    { to: '/finance/goals', icon: Target, label: t('finance.nav.goals') },
    { to: '/finance/report', icon: ChartColumn, label: t('finance.nav.report') },
  ];
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('finance.title')}
        description={<PeriodLabel period={state.period} daysLeft={state.daysLeft} />}
        actions={
          <Button asChild>
            <Link to="/finance/expense/new">
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.expense.cta')}
            </Link>
          </Button>
        }
      />
      <SalaryPrompt state={state} />
      <section aria-labelledby="finance-remaining" className="mt-5 rounded-lg border bg-card p-4">
        <h2 id="finance-remaining" className="text-sm text-muted-foreground">
          {t('finance.home.remaining')}
        </h2>
        <p
          className={`mt-1 text-3xl font-bold tabular-nums ${balances.remaining < 0 ? 'text-destructive' : ''}`}
        >
          {formatRupiah(balances.remaining)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t('finance.home.incomeSpent', {
            income: formatRupiah(balances.income),
            spent: formatRupiah(balances.spent),
          })}
          {balances.general !== 0
            ? ` · ${t('finance.home.general', { amount: formatRupiah(balances.general) })}`
            : ''}
        </p>
        <AllocationBar pockets={state.activePockets} balances={balances} />
        {balances.income === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t('finance.home.noIncome')}</p>
        ) : null}
      </section>

      <section aria-labelledby="finance-pockets" className="mt-6">
        <h2 id="finance-pockets" className="text-[17px] font-semibold tracking-tight">
          {t('finance.home.pockets')}
        </h2>
        <PocketList state={state} />
      </section>

      <nav
        aria-label={t('finance.nav.label')}
        className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {links.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-11 items-center gap-2 rounded-full border border-input bg-card px-4 py-2 text-sm font-medium transition-colors duration-200 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
      </nav>
      <p className="mt-6 text-xs text-muted-foreground">{t('finance.disclaimer')}</p>
    </div>
  );
}
