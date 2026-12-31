import { Button } from '@lazy-breaker/ui';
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
    <section aria-labelledby="timer-label timer-title">
      <p id="timer-label" className="text-sm text-muted-foreground">
        {t(label)}
      </p>
      <h2
        id="timer-title"
        className="mt-0.5 text-xl leading-snug font-semibold tracking-tight text-pretty wrap-break-word"
      >
        {title}
      </h2>
      <p className="text-sm text-muted-foreground empty:hidden">
        {[...about, ...(turn && !pausedAt ? [turn] : [])].join(', ')}
      </p>
      <p className="mt-1 text-[2.125rem] leading-[1.2] font-semibold tracking-tight tabular-nums lg:text-[2.75rem]">
        {formatClockDuration(seconds)}
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5 sm:mt-5">
        <Button size="lg" onClick={() => setFinishOpen(true)}>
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
    </section>
  );
}
