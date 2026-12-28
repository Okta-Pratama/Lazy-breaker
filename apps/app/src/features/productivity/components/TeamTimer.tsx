import { groupTimeLog, productiveDay } from '@lazy-breaker/core';
import { Button, Panel } from '@lazy-breaker/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDayOptions } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { RunningPanel } from './RunningPanel';

/**
 * Timer di atas papan tim, sama dengan di tab Tugas pribadi. Di tim timernya selalu milik sebuah
 * tugas, jadi saat diam ia hanya menunjukkan caranya dan waktuku hari ini di tim ini. Catatannya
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
  if (running) return <RunningPanel />;
  return (
    <Panel
      aria-label={t('focus.timer.idleTitle')}
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-5 sm:py-2.5"
    >
      <p className="min-w-0 flex-[1_1_16rem] text-sm text-pretty text-muted-foreground">
        {t('focus.timer.teamHint')}
      </p>
      <Button asChild variant="link" size="link">
        <Link to={`/spaces/${spaceId}/tracking`}>
          {seconds >= 60
            ? t('focus.timer.teamToday', { time: formatSpent(seconds, t) })
            : t('spaces.team.fullReport')}
        </Link>
      </Button>
    </Panel>
  );
}
