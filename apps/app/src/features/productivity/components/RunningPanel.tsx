import { Button, Panel } from '@lazy-breaker/ui';
import { Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { formatClockDuration } from '../lib/duration';
import { useTimerStore } from '../lib/timer-store';
import { useRunningTimer } from '../lib/use-running-timer';
import { useTimerActions } from '../lib/use-timer';

/** Puncak tab Tugas selama timer berjalan: sedang mengerjakan apa, dan sudah berapa lama. */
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
      // HP: tombolnya di samping, bukan di bawah, supaya papan tugasnya tetap terlihat. Di huruf
      // yang sangat besar tombolnya turun, bukan judulnya yang terhimpit.
      className="flex flex-wrap items-center gap-4 max-sm:p-4 sm:gap-6"
    >
      <div className="flex min-w-0 flex-[1_1_5.5rem] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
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
          <p className="text-sm text-muted-foreground empty:hidden">
            {[...about, ...(turn && !pausedAt ? [turn] : [])].join(', ')}
          </p>
        </div>
        <p className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
          {formatClockDuration(seconds)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 sm:gap-4">
        <Button size="lg" className="order-last max-sm:px-4" onClick={() => setFinishOpen(true)}>
          {t('focus.timer.stop')}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="max-sm:px-3.5"
          aria-label={t(pausedAt ? 'focus.timer.resume' : 'focus.timer.pause')}
          onClick={() => (pausedAt ? void resume(session) : pause(session))}
        >
          {pausedAt ? (
            <Play aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <Pause aria-hidden="true" strokeWidth={1.75} />
          )}
          <span className="max-sm:hidden">
            {t(pausedAt ? 'focus.timer.resume' : 'focus.timer.pause')}
          </span>
        </Button>
      </div>
    </Panel>
  );
}
