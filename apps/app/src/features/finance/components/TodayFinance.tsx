import { Button, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Gauge } from '@/shared/Ruler';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Uang periode ini di Hari Ini (12 §6): sisanya, jatah hari ini, dan tombol catat cepat. */
export function TodayFinance() {
  const { t } = useTranslation();
  const state = useFinance();
  if (!state?.settings.enabled) return null;
  const { spent, remaining } = state.balances;
  const { daily } = state;
  return (
    <Gauge
      label={
        <Link to="/finance" className={ROW_LINK_CLASS}>
          {t('finance.today.title')}
        </Link>
      }
      text={t(remaining < 0 ? 'finance.today.over' : 'finance.today.left', {
        amount: formatRupiah(Math.abs(remaining)),
      })}
      value={spent}
      // Uang periode ini = yang sudah terpakai + sisanya (termasuk bawaan periode lalu).
      limit={spent + remaining}
    >
      <p>
        {daily.pockets.length > 0
          ? t('finance.today.daily', {
              amount: formatRupiah(daily.perDay),
              names: daily.pockets.map((p) => p.name).join(', '),
            })
          : t(
              state.settings.incomeType === 'fixed'
                ? 'finance.today.daysLeft'
                : 'finance.home.cover',
              { count: state.daysLeft },
            )}
      </p>
      <Button asChild variant="link" size="link" className="relative my-0 px-0">
        <Link to="/finance/expense/new" state={{ back: '/' } satisfies BackState}>
          <Plus aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
          {t('finance.expense.title')}
        </Link>
      </Button>
    </Gauge>
  );
}
