import { Button, cn } from '@lazy-breaker/ui';
import { Minus, Plus } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import type { SalaryQuestion } from '../lib/use-salary-question';
import { isWaiting, type FinanceState } from '../lib/use-finance';

const BACK: BackState = { back: '/finance' };

/** Bagian teratas Keuangan, langsung di latar halaman: berapa yang aman dipakai hari ini, atau pertanyaan uang masuk. */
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
      <Headline
        title={t(fixed ? 'finance.salary.prompt' : 'finance.home.askTitle')}
        note={t('finance.home.askNote')}
      >
        {salary?.amount ? (
          <>
            <Button disabled={salary.busy} onClick={salary.record}>
              {t('finance.salary.record', { amount: formatRupiah(salary.amount) })}
            </Button>
            <Button asChild variant="outline">
              <Link to="/finance/income/new?kind=salary" state={BACK}>
                {t('finance.salary.different')}
              </Link>
            </Button>
          </>
        ) : (
          <Button asChild>
            <Link to={`/finance/income/new${fixed ? '?kind=salary' : ''}`} state={BACK}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.income.title')}
            </Link>
          </Button>
        )}
      </Headline>
    );
  }

  const hasDaily = daily.pockets.length > 0;
  return (
    <Headline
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
      <Button asChild>
        <Link to="/finance/expense/new" state={BACK}>
          <Minus aria-hidden="true" strokeWidth={1.75} />
          {t('finance.home.out')}
        </Link>
      </Button>
      <Button asChild variant="outline">
        <Link to="/finance/income/new" state={BACK}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('finance.home.in')}
        </Link>
      </Button>
    </Headline>
  );
}

/** Dengan `label` judulnya nominal besar, tanpa itu judulnya pertanyaan. */
function Headline({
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
  /** Tombol, yang utama lebih dulu. */
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={label ? 'finance-label finance-now' : 'finance-now'}
      className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"
    >
      <div className="@container min-w-0 flex-[1_1_18rem]">
        {label ? (
          <p id="finance-label" className="text-sm text-muted-foreground">
            {label}
          </p>
        ) : null}
        <h2
          id="finance-now"
          // Nominal panjang mengecil secukupnya, supaya selalu sebaris.
          style={{ '--chars': title.length } as CSSProperties}
          className={cn(
            'font-semibold tracking-tight',
            label
              ? 'text-[length:min(3.25rem,calc(100cqi/var(--chars)/0.62))] leading-[1.2] tabular-nums'
              : 'mb-1 text-2xl leading-tight text-balance',
            over && 'text-destructive',
          )}
        >
          {title}
        </h2>
        <p className="max-w-[60ch] text-sm text-muted-foreground">{note}</p>
      </div>
      <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:*:flex-[1_1_7.5rem] max-sm:*:px-2">
        {children}
      </div>
    </section>
  );
}
