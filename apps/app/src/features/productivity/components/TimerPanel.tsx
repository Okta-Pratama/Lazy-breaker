import type { RowOf } from '@lazy-breaker/core';
import { Button, Panel, Skeleton } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useActivityTypes } from '../lib/hooks';
import { lastType } from '../lib/last-type';
import { useTimerStore } from '../lib/timer-store';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { RunningPanel } from './RunningPanel';

/** Puncak tab Tugas: timer yang berjalan, atau tombol untuk memulai tanpa tugas. */
export function TimerPanel() {
  const { t } = useTranslation();
  const running = useRunningSession();
  const types: RowOf<'activity_types'>[] | undefined = useActivityTypes();
  const sessions = useMySessions();
  const requestStart = useTimerStore((s) => s.requestStart);
  if (running === undefined || !types || !sessions) {
    return <Skeleton className="h-24 w-full" aria-busy="true" />;
  }
  if (running) return <RunningPanel />;
  return (
    <Panel
      aria-labelledby="timer-idle"
      className="flex flex-wrap items-center justify-between gap-4 max-sm:p-4"
    >
      <div className="min-w-0 flex-[1_1_12rem]">
        <h2 id="timer-idle" className="text-base leading-snug font-semibold tracking-tight">
          {t('focus.timer.idleTitle')}
        </h2>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          {t('focus.timer.idleHint')}
        </p>
      </div>
      <Button
        size="lg"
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
    </Panel>
  );
}
