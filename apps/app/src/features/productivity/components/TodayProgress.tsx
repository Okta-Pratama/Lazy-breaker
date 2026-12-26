import { Button, ROW_LINK_CLASS, Sheet, SheetContent, SheetHeader } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { Gauge } from '@/shared/Ruler';
import { useStats } from '../lib/use-stats';
import { ScoreParts } from './ScoreParts';

/** Menit produktif hari ini dari targetnya, dan skornya yang bisa dibuka rinciannya. */
export function TodayProgress() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const stats = useStats();
  if (!stats) return null;
  const done = stats.todayMinutes;
  const { score } = stats.score;
  const streak = stats.streak.current;
  return (
    <>
      <Gauge
        label={
          <Link to="/focus/stats" className={ROW_LINK_CLASS}>
            {t('focus.stats.focusTime')}
          </Link>
        }
        text={t('focus.stats.progress', {
          done: formatMinutes(done, t),
          target: formatMinutes(stats.targetMinutes, t),
        })}
        // Melewati target itu bagus, jadi tidak merah.
        value={Math.min(done, stats.targetMinutes)}
        limit={stats.targetMinutes}
      >
        {streak > 0 ? <p>{t('focus.stats.todayStreak', { count: streak })}</p> : null}
        {score === null ? (
          <p>{t('focus.stats.scoreNone')}</p>
        ) : (
          // Angka skor tanpa penjelasan tidak berarti apa-apa (T12), jadi rinciannya satu ketukan.
          <Button
            variant="link"
            size="link"
            className="z-10 px-0 underline underline-offset-4"
            onClick={() => setOpen(true)}
          >
            {t('focus.stats.todayScore', { score })}
          </Button>
        )}
      </Gauge>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent aria-describedby={undefined}>
          <SheetHeader closeLabel={t('common.close')}>{t('focus.stats.scoreTitle')}</SheetHeader>
          <ScoreParts stats={stats} onToday />
          <Button asChild variant="outline" size="lg">
            <Link to="/focus/stats">{t('focus.stats.openStats')}</Link>
          </Button>
        </SheetContent>
      </Sheet>
    </>
  );
}
