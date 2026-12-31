import { useTranslation } from 'react-i18next';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { ReceiptPicture } from '@/shared/pictures/ReceiptPicture';
import { ExpenseForm } from '../components/ExpenseForm';
import { useFinance } from '../lib/use-finance';

/** Dari tombol di notifikasi tagihan; alamat yang diutak-atik cukup membuka formulir kosong. */
const amountOf = (raw: string | null): number =>
  raw !== null && /^[1-9]\d{0,11}$/.test(raw) ? Number(raw) : 0;

/** Catat uang keluar baru, atau ubah dan hapus yang sudah ada (`/finance/expense/:id`, T2). */
export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useFinance();
  const backTo = useBackTo('/finance');
  const title = t(id ? 'finance.expense.editTitle' : 'finance.expense.title');

  if (!state) {
    return (
      <Page picture={<ReceiptPicture />} title={title} backTo={backTo}>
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
      <Page picture={<ReceiptPicture />} title={title} backTo={backTo}>
        <p className="text-sm text-muted-foreground">{t('finance.missing')}</p>
      </Page>
    );
  }
  return (
    <Page title={title} backTo={backTo} ownHead>
      <ExpenseForm
        key={id ?? 'new'}
        state={state}
        expense={expense}
        initialPocket={params.get('pocket')}
        initialAmount={amountOf(params.get('amount'))}
        backTo={backTo}
      />
    </Page>
  );
}
