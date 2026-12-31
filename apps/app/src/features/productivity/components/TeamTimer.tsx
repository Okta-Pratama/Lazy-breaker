import { groupTimeLog, productiveDay } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDayOptions } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { ClimbHero } from './ClimbHero';
import { RunningPanel } from './RunningPanel';
import { TodayCount } from './TodayCount';

/**
 * Puncak papan tim, sama dengan di tab Tugas pribadi: gunungnya berisi tugas hari ini seluruh tim.
 * Di tim timernya selalu milik sebuah
 * tugas, jadi tidak ada tombol mulai, hanya caranya dan waktuku hari ini di tim ini. Catatannya
 * satu baris `activity_sessions` yang dibaca laporan tim dan Perkembangan, bukan dua salinan.
 */
export function TeamTimer({ spaceId }: { spaceId: string }) {
  const { t } = useTranslation();
  const running = useRunningSession();
  const sessions = useMySessions();
  const options = useDayOptions();
  const now = useNow();
  const seconds = useMemo(() => {
    if (!sessions || !options) return 0;
    const here = sessions.filter((s) => s.space_id === spaceId);
    const today = productiveDay(now, options);
    return groupTimeLog(here, options, now).find((d) => d.day === today)?.seconds ?? 0;
  }, [sessions, options, now, spaceId]);
  return (
    <ClimbHero spaceId={spaceId}>
      {running ? (
        <RunningPanel />
      ) : (
        <section aria-labelledby="today-count">
          <TodayCount id="today-count" spaceId={spaceId} />
          <p className="mt-4 text-sm text-pretty text-muted-foreground max-sm:hidden">
            {t('focus.timer.teamHint')}
          </p>
          <Button asChild variant="link" size="link" className="mt-2">
            <Link to={`/spaces/${spaceId}/tracking`}>
              {seconds >= 60
                ? t('focus.timer.teamToday', { time: formatSpent(seconds, t) })
                : t('spaces.team.fullReport')}
            </Link>
          </Button>
        </section>
      )}
    </ClimbHero>
  );
}
