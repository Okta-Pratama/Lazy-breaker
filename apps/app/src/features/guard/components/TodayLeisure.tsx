import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/productivity';
import { formatMinutes } from '@/shared/format-minutes';
import { SummaryRow } from '@/shared/SummaryRow';
import { quotaSummary } from '../lib/summary';
import { useGuardDay, useGuardRows } from '../lib/use-guard-data';

/** Waktu Santai hari ini di layar Hari Ini. Tidak tampil bila kunci aplikasi belum dipakai. */
export function TodayLeisure() {
  const { t } = useTranslation();
  const rows = useGuardRows();
  const day = useGuardDay(useNow(60_000));
  if (!rows || !day) return null;
  const { granted, used, remaining } = quotaSummary(rows.ledger, rows.usage, day.today);
  if (granted === 0 && used === 0) return null;
  return (
    <SummaryRow
      to="/guard"
      label={t('guard.today.title')}
      value={t(remaining < 0 ? 'guard.today.over' : 'guard.today.left', {
        time: formatMinutes(Math.abs(remaining), t),
      })}
      over={remaining < 0}
    />
  );
}
