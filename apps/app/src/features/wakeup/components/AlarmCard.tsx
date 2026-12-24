import type { RowOf } from '@lazy-breaker/core';
import { Card, cn, Switch } from '@lazy-breaker/ui';
import { AlarmClock, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { describeAlarmTime } from '../lib/describe';
import { formatRing } from '../lib/format';

/** Satu baris alarm: nama, aturan waktu, bunyi berikutnya, dan sakelar aktif. */
export function AlarmCard({
  alarm,
  eventTitle,
  next,
  timeZone,
  now,
  onToggle,
}: {
  alarm: RowOf<'wake_alarms'>;
  eventTitle: string | null;
  next: Date | undefined;
  timeZone: string;
  now: Date;
  onToggle: (enabled: boolean) => void;
}) {
  const { t, i18n } = useTranslation();
  const orphan = alarm.time_mode === 'linked_event' && eventTitle === null;
  const status = !alarm.is_enabled
    ? t('wakeup.off')
    : next
      ? t('wakeup.next', { time: formatRing(next, now, timeZone, i18n.language, t) })
      : t('wakeup.noNext');
  return (
    <Card className="flex items-center gap-3 p-3 sm:p-4">
      <Link
        to={`/wakeup/${alarm.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-md',
            alarm.is_enabled
              ? 'bg-accent text-accent-foreground'
              : 'bg-secondary text-muted-foreground',
          )}
        >
          <AlarmClock aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn('truncate font-medium', !alarm.is_enabled && 'text-muted-foreground')}>
            {alarm.label}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {describeAlarmTime(alarm, eventTitle, t)}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {orphan ? t('wakeup.missingEvent') : status}
          </p>
        </div>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      <Switch
        checked={alarm.is_enabled}
        aria-label={t('wakeup.toggle', { label: alarm.label })}
        onCheckedChange={onToggle}
      />
    </Card>
  );
}
