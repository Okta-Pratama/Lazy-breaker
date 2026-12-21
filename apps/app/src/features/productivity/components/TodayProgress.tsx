import { Card } from '@lazy-breaker/ui';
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
    <section aria-labelledby="today-progress-title" className="mt-8">
      <h2 id="today-progress-title" className="text-[17px] font-semibold tracking-tight">
        {t('focus.stats.todayCard.title')}
      </h2>
      {/* Kartu sorotan charcoal bermotif titik: angka harian paling penting di samping jadwal. */}
      <Card
        tone="ink"
        motif="dots"
        className="mt-3 transition-transform duration-150 hover:-translate-y-0.5"
      >
        <Link
          to="/focus/stats"
          className="flex items-center gap-4 rounded-lg p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <TargetRing
            minutes={weighted}
            targetMinutes={stats.targetMinutes}
            size={76}
            tone="onDark"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold">
              {score === null
                ? t('focus.stats.scoreNone')
                : t('focus.stats.todayCard.score', { score })}
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
              <Flame aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              {t('focus.stats.streakCurrent', { count: stats.streak.current })}
            </span>
            <span className="mt-1.5 block text-[13px] font-semibold text-sand">
              {t('focus.stats.todayCard.open')}
            </span>
          </span>
          <ChevronRight
            aria-hidden="true"
            className="size-4 text-muted-foreground"
            strokeWidth={1.75}
          />
        </Link>
      </Card>
    </section>
  );
}
