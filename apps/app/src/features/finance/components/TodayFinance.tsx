import { Button } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SummaryNumber } from '@/shared/SummaryNumber';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Uang di Ringkasan Hari Ini (12 §6): yang boleh dipakai hari ini, lalu sisa bulannya. */
export function TodayFinance() {
  const { t } = useTranslation();
  const state = useFinance();
  if (!state?.settings.enabled) return null;
  const { remaining, spent } = state.balances;
  const { daily, daysLeft, settings } = state;
  const over = remaining < 0;
  const shared = {
    to: '/finance',
    place: t('nav.finance'),
    // Bagian uang bulan ini yang masih ada.
    part: over ? 1 : remaining / Math.max(1, remaining + spent),
  };
  // Tanpa pos harian tidak ada jatah per hari, jadi yang ditulis sisa bulannya saja.
  if (over || daily.pockets.length === 0) {
    return (
      <SummaryNumber
        {...shared}
        label={t('finance.today.title')}
        value={t(over ? 'finance.today.over' : 'finance.today.left', {
          amount: formatRupiah(Math.abs(remaining)),
        })}
        left={t(settings.incomeType === 'fixed' ? 'finance.today.daysLeft' : 'finance.home.cover', {
          count: daysLeft,
        })}
        over={over}
      />
    );
  }
  return (
    <SummaryNumber
      {...shared}
      label={t('finance.today.allowed')}
      value={formatRupiah(daily.perDay)}
      left={t('finance.today.monthLeft')}
      right={formatRupiah(remaining)}
    />
  );
}

/** Tombol cepat di kepala Hari Ini; hanya untuk yang memakai Keuangan. */
export function AddExpenseButton() {
  const { t } = useTranslation();
  if (!useFinance()?.settings.enabled) return null;
  return (
    <Button asChild variant="outline" size="lg" className="bg-card [&_svg]:text-sky">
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
