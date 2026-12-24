import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useNow } from '@/features/productivity';
import { formatMinutes } from '@/shared/format-minutes';
import { Gauge } from '@/shared/Ruler';
import { quotaSummary } from '../lib/summary';
import { useGuardDay, useGuardRows } from '../lib/use-guard-data';

/** Waktu Santai hari ini di layar Hari Ini. Tidak tampil bila Lazy Guard belum dipakai. */
export function TodayLeisure() {
  const { t } = useTranslation();
  const rows = useGuardRows();
  const day = useGuardDay(useNow(60_000));
  if (!rows || !day) return null;
  const { granted, used } = quotaSummary(rows.ledger, rows.usage, day.today);
  if (granted === 0 && used === 0) return null;
  const over = used > granted;
  return (
    <Gauge
      label={
        <Link to="/guard" className={ROW_LINK_CLASS}>
          {t('guard.today.title')}
        </Link>
      }
      text={t(over ? 'guard.today.over' : 'guard.today.left', {
        time: formatMinutes(Math.abs(granted - used), t),
      })}
      value={used}
      limit={granted}
    />
  );
}
