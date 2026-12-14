import type { FinancePeriod } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatDay } from '../lib/format';

/** "25 Nov – 24 Des · 11 hari lagi sampai gajian". */
export function PeriodLabel({ period, daysLeft }: { period: FinancePeriod; daysLeft: number }) {
  const { t, i18n } = useTranslation();
  return (
    <>
      {formatDay(period.start, i18n.language)} – {formatDay(period.end, i18n.language)} ·{' '}
      {t('finance.home.daysLeft', { count: daysLeft })}
    </>
  );
}
