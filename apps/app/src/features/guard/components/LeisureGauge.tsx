import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { Gauge } from '@/shared/Ruler';
import type { QuotaSummary } from '../lib/summary';

/** Waktu Santai hari ini sebagai garis ukur; seluruhnya tautan ke [to]. */
export function LeisureGauge({
  summary: { granted, used, remaining },
  to,
  children,
}: {
  summary: QuotaSummary;
  to: string;
  /** Keterangan kecil di bawah garisnya. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Gauge
      label={
        <Link to={to} className={ROW_LINK_CLASS}>
          {t('guard.today.title')}
        </Link>
      }
      text={t(remaining < 0 ? 'guard.today.over' : 'guard.today.left', {
        time: formatMinutes(Math.abs(remaining), t),
      })}
      value={used}
      limit={granted}
    >
      {children}
    </Gauge>
  );
}
