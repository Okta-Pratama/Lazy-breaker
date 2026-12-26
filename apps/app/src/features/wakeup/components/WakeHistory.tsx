import { wakeStats } from '@lazy-breaker/core';
import { Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Gauge } from '@/shared/Ruler';
import { formatDuration } from '../lib/format';
import { useWakeLogs } from '../lib/hooks';

const DAY = 24 * 60 * 60_000;

/** 30 hari terakhir: berapa kali bangun tepat waktu (08 §8). Hilang sebelum ada alarm yang berbunyi. */
export function WakeHistory({ now }: { now: Date }) {
  const { t } = useTranslation();
  const logs = useWakeLogs();
  if (!logs) return null;
  const since = now.getTime() - 30 * DAY;
  const stats = wakeStats(logs.filter((l) => new Date(l.scheduled_for).getTime() >= since));
  if (stats.total === 0 && stats.emergencies === 0) return null;
  const about = [
    stats.averageSecondsToWake === null
      ? null
      : t('wakeup.history.average', { time: formatDuration(stats.averageSecondsToWake, t) }),
    stats.hardestChallenge
      ? t('wakeup.history.slowest', {
          name: t(`wakeup.history.challenge.${stats.hardestChallenge}`),
        })
      : null,
    stats.emergencies > 0 ? t('wakeup.history.emergencies', { count: stats.emergencies }) : null,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Section id="wake-history" title={t('wakeup.history.title')}>
      {stats.total > 0 ? (
        <Gauge
          label={t('wakeup.history.onTime')}
          text={t('wakeup.history.value', { done: stats.onTime, count: stats.total })}
          value={stats.onTime}
          limit={stats.total}
        >
          {about}
        </Gauge>
      ) : (
        <p className="text-sm text-muted-foreground">{about}</p>
      )}
    </Section>
  );
}
