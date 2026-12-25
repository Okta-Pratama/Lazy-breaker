import type { FinancePeriod } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { formatPeriod } from '../lib/format';

/** "25 Nov – 24 Des, 11 hari lagi sampai gajian"; tanpa gajian hanya nama bulannya. */
export function PeriodLabel({
  period,
  daysLeft,
}: {
  period: FinancePeriod;
  /** `null` = penghasilan tidak tetap. */
  daysLeft: number | null;
}) {
  const { t, i18n } = useTranslation();
  return (
    <>
      {formatPeriod(period, i18n.language)}
      {daysLeft === null ? null : `, ${t('finance.home.daysLeft', { count: daysLeft })}`}
    </>
  );
}
