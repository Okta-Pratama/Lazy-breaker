import type { checkLongSession } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { formatClockDuration } from '../lib/duration';
import type { RunningTimer } from '../lib/use-running-timer';

/**
 * Timer yang berjalan, menempel di atas semua halaman. Di tab Tugas panelnya sudah menampilkan hal
 * yang sama, jadi `alertOnly`: hanya pertanyaan "Masih dikerjakan?" yang tetap muncul.
 */
export function TimerBar({
  timer,
  alertOnly,
  longCheck,
  idleSince,
  maxHours,
  onPause,
  onResume,
  onStop,
  onStillRunning,
}: {
  timer: RunningTimer;
  alertOnly: boolean;
  longCheck: ReturnType<typeof checkLongSession>;
  /** Jam mulai tidak aktif yang belum dijawab. */
  idleSince: string | null;
  maxHours: number;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onStillRunning: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { title, pausedAt, seconds, phase } = timer;
  const resting = phase !== null && phase.phase !== 'focus';
  const asking = longCheck.state === 'ask';
  if (alertOnly && !asking) return null;

  let status: string | null = null;
  if (pausedAt) status = t('focus.timer.paused');
  else if (idleSince) status = t('focus.timer.idle.badge', { clock: idleSince });
  else if (resting) {
    status = [
      t('focus.timer.resting'),
      t('focus.timer.focusIn', { time: formatMinutes(Math.ceil(phase.remainingSeconds / 60), t) }),
    ].join(', ');
  }

  return (
    <div
      role="region"
      aria-label={t('focus.timer.region')}
      className="sticky top-0 z-30 border-b bg-background/95 px-5 py-1.5 backdrop-blur sm:px-6"
    >
      {alertOnly ? null : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            to="/focus?view=boards"
            className="flex min-h-11 min-w-0 flex-[1_1_5rem] items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2 shrink-0 rounded-full',
                pausedAt || resting ? 'bg-muted-foreground' : 'animate-pulse bg-sky',
              )}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{title}</span>
              {status ? (
                <span className="block truncate text-xs text-muted-foreground">{status}</span>
              ) : null}
            </span>
          </Link>
          <span className="text-sm font-medium tabular-nums">{formatClockDuration(seconds)}</span>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t(pausedAt ? 'focus.timer.resume' : 'focus.timer.pause')}
            onClick={pausedAt ? onResume : onPause}
          >
            {pausedAt ? (
              <Play aria-hidden="true" strokeWidth={1.75} />
            ) : (
              <Pause aria-hidden="true" strokeWidth={1.75} />
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label={t('focus.timer.stopNamed', { title })}
            onClick={onStop}
          >
            {t('focus.timer.stop')}
          </Button>
        </div>
      )}
      {asking ? (
        <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 text-sm">
          <span className="min-w-0 flex-[1_1_16rem]">
            {t('focus.timer.stillRunning', {
              hours: maxHours,
              clock: new Intl.DateTimeFormat(i18n.language, {
                hour: '2-digit',
                minute: '2-digit',
              }).format(longCheck.stopAt),
            })}
          </span>
          <Button size="sm" onClick={onStillRunning}>
            {t('focus.timer.stillYes')}
          </Button>
          <Button size="sm" variant="outline" onClick={onStop}>
            {t('focus.timer.stop')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
