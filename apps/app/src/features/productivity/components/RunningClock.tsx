import { useTranslation } from 'react-i18next';
import { formatClockDuration } from '../lib/duration';
import { useRunningTimer } from '../lib/use-running-timer';

/** Waktu timer yang sedang berjalan, di tugas yang dikerjakan. Berdetak sendiri, bukan sekartu. */
export function RunningClock() {
  const { t } = useTranslation();
  const timer = useRunningTimer();
  return (
    <span className="flex items-center gap-1.5 font-medium text-foreground tabular-nums">
      <span
        aria-hidden="true"
        className={
          timer?.pausedAt
            ? 'size-2 rounded-full bg-muted-foreground'
            : 'size-2 animate-pulse rounded-full bg-sky'
        }
      />
      <span className="sr-only">{t('focus.log.runningCard')}</span>
      {timer ? formatClockDuration(timer.seconds) : null}
    </span>
  );
}
