import { dailyAllowance } from '@lazy-breaker/core';
import { Button, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Gauge } from '@/shared/Ruler';
import { formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Uang periode ini di Hari Ini (12 §6): sisanya, jatah hari ini, dan tombol catat cepat. */
export function TodayFinance() {
  const { t } = useTranslation();
  const state = useFinance();
  if (!state?.settings.enabled) return null;
  const { spent, remaining, pockets } = state.balances;
  const dailyIds = new Set(state.activePockets.filter((p) => p.is_daily).map((p) => p.id));
  // Total induk sudah memuat anaknya: anak harian di bawah induk harian tidak dihitung dua kali.
  const daily = state.activePockets.filter(
    (p) => p.is_daily && (p.parent_id === null || !dailyIds.has(p.parent_id)),
  );
  const today = daily.reduce(
    (sum, p) =>
      sum + dailyAllowance(pockets[p.id]?.total ?? 0, state.daysLeft, state.settings.dailyRoundTo),
    0,
  );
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
        {daily.length > 0
          ? t('finance.today.daily', {
              amount: formatRupiah(today),
              names: daily.map((p) => p.name).join(', '),
            })
          : t('finance.today.daysLeft', { count: state.daysLeft })}
      </p>
      <Button asChild variant="link" size="link" className="relative my-0 px-0">
        <Link to="/finance/expense/new">
          <Plus aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
          {t('finance.expense.cta')}
        </Link>
      </Button>
    </Gauge>
  );
}
