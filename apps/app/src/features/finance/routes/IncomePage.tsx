import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { IncomeForm } from '../components/IncomeForm';
import { IncomeList } from '../components/IncomeList';
import { SalarySettings } from '../components/SalarySettings';
import { useFinance } from '../lib/use-finance';

export function Component() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const state = useFinance();
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  return (
    <Page
      title={t('finance.income.title')}
      description={t('finance.income.description')}
      backTo="/finance"
    >
      {state ? (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="income-new">
            <h2 id="income-new" className="mb-3 text-base font-semibold">
              {t('finance.income.newTitle')}
            </h2>
            <IncomeForm
              state={state}
              initialKind={
                state.settings.incomeType === 'fixed' && params.get('kind') === 'salary'
                  ? 'salary'
                  : 'other'
              }
            />
          </section>
          <section aria-labelledby="income-list">
            <h2 id="income-list" className="text-base font-semibold tracking-tight">
              {t('finance.income.listTitle')}
            </h2>
            <IncomeList state={state} />
          </section>
          {state.settings.incomeType === 'fixed' ? (
            <section aria-labelledby="income-salary">
              <h2 id="income-salary" className="mb-3 text-base font-semibold">
                {t('finance.income.salaryTitle')}
              </h2>
              <SalarySettings state={state} />
            </section>
          ) : null}
        </div>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Page>
  );
}
