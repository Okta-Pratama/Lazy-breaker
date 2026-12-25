import { Button, cn, Panel } from '@lazy-breaker/ui';
import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import type { SalaryQuestion } from '../lib/use-salary-question';
import { isWaiting, type FinanceState } from '../lib/use-finance';

const BACK: BackState = { back: '/finance' };

/** Panel utama Keuangan: berapa yang aman dipakai hari ini, atau pertanyaan uang masuk. */
export function FinancePanel({
  state,
  salary,
}: {
  state: FinanceState;
  salary: SalaryQuestion | null;
}) {
  const { t } = useTranslation();
  const { balances, daily, settings } = state;
  const fixed = settings.incomeType === 'fixed';

  if (isWaiting(state)) {
    return (
      <Frame
        title={t(fixed ? 'finance.salary.prompt' : 'finance.home.askTitle')}
        note={t('finance.home.askNote')}
      >
        {salary?.amount ? (
          <>
            <Button size="lg" disabled={salary.busy} onClick={salary.record}>
              {t('finance.salary.record', { amount: formatRupiah(salary.amount) })}
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/finance/income/new?kind=salary" state={BACK}>
                {t('finance.salary.different')}
              </Link>
            </Button>
          </>
        ) : (
          <Button asChild size="lg">
            <Link to={`/finance/income/new${fixed ? '?kind=salary' : ''}`} state={BACK}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.income.title')}
            </Link>
          </Button>
        )}
      </Frame>
    );
  }

  const hasDaily = daily.pockets.length > 0;
  return (
    <Frame
      label={t(hasDaily ? 'finance.home.safe' : 'finance.home.remaining')}
      title={formatRupiah(hasDaily ? daily.perDay : balances.remaining)}
      over={hasDaily ? daily.remaining < 0 : balances.remaining < 0}
      note={
        !hasDaily
          ? t('finance.home.incomeSpent', {
              income: formatRupiah(balances.income),
              spent: formatRupiah(balances.spent),
            })
          : daily.remaining < 0
            ? t('finance.home.safeOver', {
                names: daily.pockets.map((p) => p.name).join(', '),
                amount: formatRupiah(-daily.remaining),
              })
            : t(fixed ? 'finance.home.safeUntilPayday' : 'finance.home.safeCover', {
                names: daily.pockets.map((p) => p.name).join(', '),
                count: state.daysLeft,
              })
      }
    >
      <Button asChild size="lg">
        <Link to="/finance/expense/new" state={BACK}>
          <Minus aria-hidden="true" strokeWidth={1.75} />
          {t('finance.home.out')}
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline">
        <Link to="/finance/income/new" state={BACK}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('finance.home.in')}
        </Link>
      </Button>
    </Frame>
  );
}

function Frame({
  label,
  title,
  note,
  over = false,
  children,
}: {
  label?: string;
  title: string;
  note: string;
  over?: boolean;
  children: ReactNode;
}) {
  return (
    <Panel
      aria-labelledby={label ? 'finance-label finance-now' : 'finance-now'}
      className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-6"
    >
      <div className="@container min-w-0">
        {label ? (
          <p id="finance-label" className="text-sm font-medium text-muted-foreground">
            {label}
          </p>
        ) : null}
        <h2
          id="finance-now"
          className={cn(
            'my-1 leading-[1.2] font-semibold tracking-tight text-balance tabular-nums',
            label ? 'main-figure' : 'text-2xl',
            over && 'text-destructive',
          )}
        >
          {title}
        </h2>
        <p className="max-w-[60ch] text-sm text-muted-foreground">{note}</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-4 max-lg:*:h-auto max-lg:*:min-h-12 max-lg:*:flex-[1_1_7.5rem] max-lg:*:px-2 max-lg:*:py-2 max-lg:*:whitespace-normal">
        {children}
      </div>
    </Panel>
  );
}
