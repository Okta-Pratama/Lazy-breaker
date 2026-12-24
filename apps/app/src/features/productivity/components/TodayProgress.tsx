import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { Gauge } from '@/shared/Ruler';
import { useStats } from '../lib/use-stats';

/** Menit produktif hari ini dari targetnya, untuk layar Hari Ini. */
export function TodayProgress() {
  const { t } = useTranslation();
  const stats = useStats();
  if (!stats) return null;
  const done = Math.floor((stats.todayTotal?.weightedSeconds ?? 0) / 60);
  const { score } = stats.todayScore;
  const streak = stats.streak.current;
  return (
    <Gauge
      label={
        <Link to="/focus/stats" className={ROW_LINK_CLASS}>
          {t('nav.focus')}
        </Link>
      }
      text={t('focus.stats.goalProgress', {
        done: formatMinutes(done, t),
        target: formatMinutes(stats.targetMinutes, t),
      })}
      // Melewati target itu bagus, jadi tidak merah.
      value={Math.min(done, stats.targetMinutes)}
      limit={stats.targetMinutes}
    >
      {score === null ? t('focus.stats.scoreNone') : t('focus.stats.todayScore', { score })}
      {streak > 0 ? `, ${t('focus.stats.todayStreak', { count: streak })}` : ''}
    </Gauge>
  );
}
