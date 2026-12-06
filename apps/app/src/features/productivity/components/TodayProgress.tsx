import { ChevronRight, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useStats } from '../lib/use-stats';
import { TargetRing } from './TargetRing';

/** Kartu ringkas skor & progres target di layar Hari Ini (Fase 4E). */
export function TodayProgress() {
  const { t } = useTranslation();
  const stats = useStats();
  if (!stats) return null;
  const weighted = (stats.todayTotal?.weightedSeconds ?? 0) / 60;
  const score = stats.todayScore.score;
  return (
    <section aria-labelledby="today-progress-title" className="mt-6">
      <h2 id="today-progress-title" className="text-base font-semibold">
        {t('focus.stats.todayCard.title')}
      </h2>
      <Link
        to="/focus/stats"
        className="mt-2 flex items-center gap-4 rounded-lg border bg-card p-3 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <TargetRing minutes={weighted} targetMinutes={stats.targetMinutes} size={72} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">
            {score === null
              ? t('focus.stats.scoreNone')
              : t('focus.stats.todayCard.score', { score })}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Flame aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            {t('focus.stats.streakCurrent', { count: stats.streak.current })}
          </span>
          <span className="block text-xs text-primary">{t('focus.stats.todayCard.open')}</span>
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-4 text-muted-foreground"
          strokeWidth={1.75}
        />
      </Link>
    </section>
  );
}
