import { useTranslation } from 'react-i18next';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { ExpenseForm } from '../components/ExpenseForm';
import { useFinance } from '../lib/use-finance';

/** Catat pengeluaran baru, atau ubah dan hapus yang sudah ada (`/finance/expense/:id`, T2). */
export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useFinance();
  const backTo = useBackTo('/finance');
  const title = t(id ? 'finance.expense.editTitle' : 'finance.expense.title');

  if (!state) {
    return (
      <Page title={title} backTo={backTo}>
        {null}
      </Page>
    );
  }
  if (!state.settings.enabled) return <Navigate to="/finance" replace />;
  const expense = id
    ? state.rows.expenses.find((e) => e.id === id && e.deleted_at === null)
    : undefined;
  if (id && !expense) {
    return (
      <Page title={title} backTo={backTo}>
        <p className="text-sm text-muted-foreground">{t('finance.expense.missing')}</p>
      </Page>
    );
  }
  return (
    <Page title={title} backTo={backTo}>
      <ExpenseForm
        key={id ?? 'new'}
        state={state}
        expense={expense}
        initialPocket={params.get('pocket')}
        backTo={backTo}
      />
    </Page>
  );
}
