import { Button } from '@lazy-breaker/ui';
import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MainPanel } from '@/shared/MainPanel';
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
      <MainPanel
        id="finance"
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
      </MainPanel>
    );
  }

  const hasDaily = daily.pockets.length > 0;
  return (
    <MainPanel
      id="finance"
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
    </MainPanel>
  );
}
