import { activeMute, type RowOf } from '@lazy-breaker/core';
import { Button, Card, cn, ROW_LINK_CLASS, Section, Skeleton, Switch } from '@lazy-breaker/ui';
import { BellOff, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { formatClock, formatWallClock, useNow, useScheduleRows } from '@/features/schedule';
import { describeAlarmTime, describeRepeat } from '../lib/describe';
import { useNextRings, useSetMute, useWakeAlarms, useWakeSettings } from '../lib/hooks';
import { muteText } from '../lib/mute-text';
import { notifyWakeChanged } from '../lib/events';
import { MuteSheet } from './MuteSheet';

/** Daftar alarm di halaman Alarm & Kunci, dengan "Jangan bunyikan alarm" tepat di bawahnya (About #167). */
export function AlarmSection() {
  const { t, i18n } = useTranslation();
  const alarms = useWakeAlarms();
  const settings = useWakeSettings();
  const scheduleRows = useScheduleRows();
  const now = useNow();
  const rings = useNextRings(alarms, now);
  const repo = useRepository('wake_alarms');
  const setMute = useSetMute();
  // `?mute=1`: dibuka dari alarm yang baru dihentikan darurat.
  const [params, setParams] = useSearchParams();
  const afterEmergency = params.get('mute') === '1';
  const [open, setOpen] = useState(false);

  if (!alarms || !settings || !scheduleRows || !rings) {
    return <Skeleton className="h-56 w-full" />;
  }

  const titles = new Map(scheduleRows.events.map((e) => [e.id, e.title]));
  const mute = activeMute(settings.alarmMute, now);
  const needsLocation =
    !rings.hasLocation && alarms.some((a) => a.is_enabled && a.time_mode === 'linked_prayer');

  const toggle = async (id: string, enabled: boolean) => {
    if (!repo) return;
    await repo.update(id, { is_enabled: enabled });
    notifyWakeChanged();
  };
  const close = () => {
    setOpen(false);
    if (afterEmergency) setParams({}, { replace: true });
  };
  const time = (alarm: RowOf<'wake_alarms'>) => {
    if (alarm.time_mode === 'fixed' && alarm.alarm_time) {
      return formatWallClock(alarm.alarm_time, i18n.language);
    }
    const next = rings.next.get(alarm.id);
    return next ? formatClock(next, rings.timeZone, i18n.language) : '–';
  };
  const note = (alarm: RowOf<'wake_alarms'>) => {
    if (alarm.time_mode === 'fixed') return describeRepeat(alarm.repeat_days, t);
    const event = alarm.linked_event_id ? (titles.get(alarm.linked_event_id) ?? null) : null;
    return alarm.time_mode === 'linked_event' && event === null
      ? t('wakeup.missingEvent')
      : describeAlarmTime(alarm, event, t);
  };

  return (
    <Section
      id="alarms-title"
      title={t('wakeup.title')}
      action={
        <Button asChild variant="outline">
          <Link to="/wakeup/new" aria-label={t('wakeup.add')}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('wakeup.addShort')}
          </Link>
        </Button>
      }
    >
      <Card>
        <ul className="divide-y">
          {alarms.length === 0 ? (
            <li className="relative flex min-h-16 items-center px-5 py-3 text-muted-foreground">
              {t('wakeup.emptyDescription')}
            </li>
          ) : null}
          {alarms.map((alarm) => (
            <li
              key={alarm.id}
              className={cn(
                'relative flex items-center gap-4 px-5 py-3',
                (mute !== null || !alarm.is_enabled) && 'text-muted-foreground',
              )}
            >
              <span className="w-16 shrink-0 text-2xl leading-tight tabular-nums">
                {time(alarm)}
              </span>
              <span className="min-w-0 flex-1">
                <Link
                  to={`/wakeup/${alarm.id}`}
                  className={cn('leading-snug font-medium text-pretty', ROW_LINK_CLASS)}
                >
                  {alarm.label}
                </Link>
                <span className="block text-sm text-muted-foreground">{note(alarm)}</span>
              </span>
              <Switch
                className="relative"
                checked={alarm.is_enabled}
                aria-label={t('wakeup.toggle', { label: alarm.label })}
                onCheckedChange={(on) => void toggle(alarm.id, on)}
              />
            </li>
          ))}
          <li className="relative flex min-h-16 items-center gap-4 px-5 py-3">
            <BellOff aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
            {mute ? (
              <>
                <span role="status" className="min-w-0 flex-1">
                  <span className="block leading-snug font-medium">{t('wakeup.mute.active')}</span>
                  <span className="block text-sm text-muted-foreground">
                    {muteText(mute, now, rings.timeZone, i18n.language, t)}
                  </span>
                </span>
                <Button variant="outline" onClick={() => void setMute(null)}>
                  {t('wakeup.mute.undo')}
                </Button>
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className={cn('text-left leading-snug font-medium', ROW_LINK_CLASS)}
                  >
                    {t('wakeup.mute.title')}
                  </button>
                  <span className="block text-sm text-muted-foreground">
                    {t('wakeup.mute.hint')}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
              </>
            )}
          </li>
        </ul>
      </Card>
      {needsLocation ? (
        <p className="mt-3 text-sm text-muted-foreground">{t('wakeup.needsLocation')}</p>
      ) : null}
      <MuteSheet
        open={open || (afterEmergency && mute === null)}
        afterEmergency={afterEmergency}
        timeZone={rings.timeZone}
        onClose={close}
        onApply={(next) => {
          void setMute(next);
          close();
        }}
      />
    </Section>
  );
}
