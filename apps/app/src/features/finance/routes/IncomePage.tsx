import { useTranslation } from 'react-i18next';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { IncomePicture } from '@/shared/pictures/IncomePicture';
import { IncomeForm } from '../components/IncomeForm';
import { useFinance } from '../lib/use-finance';

/** Catat uang masuk baru, atau ubah dan hapus yang sudah ada (`/finance/income/:id`). */
export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useFinance();
  const backTo = useBackTo('/finance');
  const title = t(id ? 'finance.income.editTitle' : 'finance.income.title');

  if (!state) {
    return (
      <Page picture={<IncomePicture />} title={title} backTo={backTo}>
        {null}
      </Page>
    );
  }
  if (!state.settings.enabled) return <Navigate to="/finance" replace />;
  const income = id
    ? state.rows.incomes.find((i) => i.id === id && i.deleted_at === null)
    : undefined;
  if (id && !income) {
    return (
      <Page picture={<IncomePicture />} title={title} backTo={backTo}>
        <p className="text-sm text-muted-foreground">{t('finance.missing')}</p>
      </Page>
    );
  }
  return (
    <Page title={title} backTo={backTo} ownHead>
      <IncomeForm
        key={id ?? 'new'}
        state={state}
        income={income}
        initialKind={
          state.settings.incomeType === 'fixed' && params.get('kind') === 'salary'
            ? 'salary'
            : 'other'
        }
        backTo={backTo}
      />
    </Page>
  );
}
