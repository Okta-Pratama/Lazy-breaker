import { useNow } from '@/features/productivity';
import { quotaSummary } from '../lib/summary';
import { useGuardDay, useGuardRows } from '../lib/use-guard-data';
import { LeisureGauge } from './LeisureGauge';

/** Waktu Santai hari ini di layar Hari Ini. Tidak tampil bila kunci aplikasi belum dipakai. */
export function TodayLeisure() {
  const rows = useGuardRows();
  const day = useGuardDay(useNow(60_000));
  if (!rows || !day) return null;
  const summary = quotaSummary(rows.ledger, rows.usage, day.today);
  if (summary.granted === 0 && summary.used === 0) return null;
  return <LeisureGauge summary={summary} to="/guard" />;
}
