import { Button } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SummaryRow } from '@/shared/SummaryRow';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Uang di Ringkasan Hari Ini (12 §6): yang boleh dipakai hari ini, lalu sisa bulannya. */
export function TodayFinance() {
  const { t } = useTranslation();
  const state = useFinance();
  if (!state?.settings.enabled) return null;
  const { remaining } = state.balances;
  const { daily, daysLeft, settings } = state;
  const left = t(remaining < 0 ? 'finance.today.over' : 'finance.today.left', {
    amount: formatRupiah(Math.abs(remaining)),
  });
  // Tanpa pos harian tidak ada jatah per hari, jadi yang ditulis sisa bulannya saja.
  if (remaining < 0 || daily.pockets.length === 0) {
    return (
      <SummaryRow
        to="/finance"
        label={t('finance.today.title')}
        note={t(settings.incomeType === 'fixed' ? 'finance.today.daysLeft' : 'finance.home.cover', {
          count: daysLeft,
        })}
        value={left}
        over={remaining < 0}
      />
    );
  }
  return (
    <SummaryRow
      to="/finance"
      label={t('finance.today.allowed')}
      note={t('finance.today.monthLeft', { amount: formatRupiah(remaining) })}
      value={formatRupiah(daily.perDay)}
    />
  );
}

/** Tombol cepat di kepala Hari Ini; hanya untuk yang memakai Keuangan. */
export function AddExpenseButton() {
  const { t } = useTranslation();
  if (!useFinance()?.settings.enabled) return null;
  return (
    <Button asChild variant="outline" size="lg">
      <Link
        to="/finance/expense/new"
        state={{ back: '/' } satisfies BackState}
        aria-label={t('finance.expense.title')}
      >
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('finance.today.add')}
      </Link>
    </Button>
  );
}
