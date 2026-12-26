import { Button, Panel } from '@lazy-breaker/ui';
import { Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { formatClockDuration } from '../lib/duration';
import { useTimerStore } from '../lib/timer-store';
import { useRunningTimer } from '../lib/use-running-timer';
import { useTimerActions } from '../lib/use-timer';

/** Panel utama tab Fokus selama timer berjalan: sedang mengerjakan apa, dan sudah berapa lama. */
export function RunningPanel() {
  const { t } = useTranslation();
  const timer = useRunningTimer();
  const { pause, resume } = useTimerActions();
  const setFinishOpen = useTimerStore((s) => s.setFinishOpen);
  if (!timer) return null;
  const { session, title, about, pausedAt, seconds, phase } = timer;
  const resting = phase !== null && phase.phase !== 'focus';
  const turn = phase
    ? t(resting ? 'focus.timer.focusIn' : 'focus.timer.restIn', {
        time: formatMinutes(Math.ceil(phase.remainingSeconds / 60), t),
      })
    : null;
  const label = pausedAt ? 'focus.timer.paused' : resting ? 'focus.timer.resting' : 'focus.log.now';

  return (
    <Panel
      aria-labelledby="timer-label timer-title"
      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-6 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-x-6"
    >
      <div className="min-w-0">
        <p id="timer-label" className="text-sm font-medium text-sky">
          {t(label)}
        </p>
        <h2
          id="timer-title"
          className="my-1 text-base leading-snug font-semibold tracking-tight text-pretty wrap-break-word"
        >
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">
          {[...about, ...(turn && !pausedAt ? [turn] : [])].join(', ')}
        </p>
      </div>
      <p className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
        {formatClockDuration(seconds)}
      </p>
      <div className="col-span-full flex gap-4 max-sm:*:flex-1 sm:col-span-1">
        <Button size="lg" className="sm:order-last" onClick={() => setFinishOpen(true)}>
          {t('focus.timer.stop')}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => (pausedAt ? void resume(session) : pause(session))}
        >
          {pausedAt ? (
            <Play aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <Pause aria-hidden="true" strokeWidth={1.75} />
          )}
          {t(pausedAt ? 'focus.timer.resume' : 'focus.timer.pause')}
        </Button>
      </div>
    </Panel>
  );
}
