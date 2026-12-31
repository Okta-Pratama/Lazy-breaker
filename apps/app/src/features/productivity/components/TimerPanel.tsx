import type { RowOf } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useActivityTypes } from '../lib/hooks';
import { lastType } from '../lib/last-type';
import { useTimerStore } from '../lib/timer-store';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { ClimbHero } from './ClimbHero';
import { RunningPanel } from './RunningPanel';
import { TodayCount } from './TodayCount';

/** Puncak tab Tugas: tugas hari ini dan tombol mulai fokus, atau timer yang sedang berjalan. */
export function TimerPanel() {
  const { t } = useTranslation();
  const running = useRunningSession();
  const types: RowOf<'activity_types'>[] | undefined = useActivityTypes();
  const sessions = useMySessions();
  const requestStart = useTimerStore((s) => s.requestStart);
  if (running === undefined || !types || !sessions) {
    return <Skeleton className="h-48 w-full" aria-busy="true" />;
  }
  return (
    <ClimbHero>
      {running ? (
        <RunningPanel />
      ) : (
        <section aria-labelledby="today-count">
          <TodayCount id="today-count" />
          <Button
            size="lg"
            className="mt-4 sm:mt-5"
            onClick={() =>
              requestStart({
                cardId: null,
                activityTypeId: lastType(sessions, types),
                spaceId: null,
                immediate: false,
              })
            }
          >
            <Play aria-hidden="true" strokeWidth={1.75} />
            {t('focus.timer.startFree')}
          </Button>
        </section>
      )}
    </ClimbHero>
  );
}
