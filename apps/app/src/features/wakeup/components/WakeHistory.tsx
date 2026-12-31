import { wakeStats } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { CARD_CLASS } from '@/shared/card';
import { useWakeLogs } from '../lib/hooks';

const DAY = 24 * 60 * 60_000;

/**
 * 30 hari terakhir: berapa kali bangun tepat waktu (08 §8). Hilang sebelum ada alarm yang
 * berbunyi. `alone`: semua alarmnya sudah dihapus, jadi tidak ada daftar untuk ditumpangi.
 */
export function WakeHistory({ now, alone = false }: { now: Date; alone?: boolean }) {
  const { t } = useTranslation();
  const logs = useWakeLogs();
  if (!logs) return null;
  const since = now.getTime() - 30 * DAY;
  const stats = wakeStats(logs.filter((l) => new Date(l.scheduled_for).getTime() >= since));
  if (stats.total === 0 && stats.emergencies === 0) return null;
  const { onTime, total, emergencies } = stats;
  return (
    <div
      className={cn(
        'text-sm text-muted-foreground',
        alone ? CARD_CLASS : 'border-t pt-3.5',
        alone ? 'pb-4' : 'pb-1',
      )}
    >
      {total > 0 ? (
        <p className="flex justify-between gap-4">
          <span>{t('wakeup.history.onTime')}</span>
          <span className="font-semibold whitespace-nowrap text-foreground tabular-nums">
            {t('wakeup.history.value', { done: onTime, count: total })}
          </span>
        </p>
      ) : null}
      {emergencies > 0 ? <p>{t('wakeup.history.emergencies', { count: emergencies })}</p> : null}
    </div>
  );
}
