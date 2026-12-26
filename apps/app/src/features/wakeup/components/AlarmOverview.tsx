import { activeMute, type AlarmListItem } from '@lazy-breaker/core';
import { Button, cn, ListRow, ROW_LINK_CLASS, Section, Skeleton, Switch } from '@lazy-breaker/ui';
import { ChevronRight, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { formatClock, formatWallClock, useNow } from '@/features/schedule';
import { MainPanel } from '@/shared/MainPanel';
import type { BackState } from '@/shared/use-back-to';
import { describeAlarm, describeMoment } from '../lib/describe';
import { ringDay, untilRing, type RingContext } from '../lib/format';
import { useAlarms, useSetMute, useSwitchAlarm, useWakeSettings, type Alarms } from '../lib/hooks';
import { muteText } from '../lib/mute-text';
import { MuteSheet } from './MuteSheet';
import { WakeHistory } from './WakeHistory';
import { WakePermissionNotice } from './WakePermissionNotice';

const BACK: BackState = { back: '/guard' };

const capital = (text: string, locale: string) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/** Kolom alarm di Alarm & Kunci: yang berikutnya, semua alarm, lalu kebiasaan bangunnya (08 §2). */
export function AlarmOverview() {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const alarms = useAlarms(now);
  const settings = useWakeSettings();
  const setMute = useSetMute();
  // `?mute=1`: dibuka dari alarm yang baru dihentikan darurat.
  const [params, setParams] = useSearchParams();
  const afterEmergency = params.get('mute') === '1';
  const [open, setOpen] = useState(false);

  if (!alarms || !settings) return <Skeleton className="h-48 w-full rounded-xl" />;

  const ctx: RingContext = { now, timeZone: alarms.timeZone, locale: i18n.language, t };
  const mute = activeMute(settings.alarmMute, now);
  const close = () => {
    setOpen(false);
    if (afterEmergency) setParams({}, { replace: true });
  };
  const add = (main: boolean) => (
    <Button asChild size="lg" variant={main ? 'default' : 'outline'}>
      <Link to="/wakeup/new">
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('wakeup.add')}
      </Link>
    </Button>
  );

  return (
    <>
      {mute ? (
        <MainPanel id="alarm" title={t('wakeup.mute.active')} note={muteText(mute, ctx)}>
          <Button size="lg" onClick={() => void setMute(null)}>
            {t('wakeup.mute.undo')}
          </Button>
          {add(false)}
        </MainPanel>
      ) : (
        <AlarmPanel alarms={alarms} ctx={ctx} add={add} onMute={() => setOpen(true)} />
      )}
      <WakePermissionNotice />
      {alarms.items.length > 0 ? (
        <Section id="alarm-list" title={t('wakeup.all')}>
          <ul className="divide-y border-t">
            {alarms.items.map((item) => (
              <AlarmRow key={item.id} item={item} alarms={alarms} ctx={ctx} />
            ))}
          </ul>
        </Section>
      ) : null}
      <WakeHistory now={now} />
      <MuteSheet
        open={open || (afterEmergency && mute === null)}
        afterEmergency={afterEmergency}
        timeZone={alarms.timeZone}
        onClose={close}
        onApply={(next) => {
          void setMute(next);
          close();
        }}
      />
    </>
  );
}

function AlarmPanel({
  alarms,
  ctx,
  add,
  onMute,
}: {
  alarms: Alarms;
  ctx: RingContext;
  add: (main: boolean) => ReactNode;
  onMute: () => void;
}) {
  const { t, locale } = ctx;
  const { items, next } = alarms;
  if (next?.at) {
    const until = untilRing(next.at, ctx);
    return (
      <MainPanel
        id="alarm"
        label={t('wakeup.nextAlarm')}
        title={formatClock(next.at, ctx.timeZone, locale)}
        note={
          <>
            <span className="block font-medium wrap-break-word text-foreground">{next.title}</span>
            {[capital(ringDay(next.at, ctx), locale), until].filter(Boolean).join(', ')}
          </>
        }
      >
        {add(true)}
        <Button size="lg" variant="outline" onClick={onMute}>
          {t('wakeup.mute.short')}
        </Button>
      </MainPanel>
    );
  }
  const waiting = alarms.hasLocation
    ? undefined
    : items.find((i) => i.on && i.alarm?.time_mode === 'linked_prayer');
  if (waiting) {
    return (
      <MainPanel
        id="alarm"
        title={t('wakeup.panel.cityTitle')}
        note={t('wakeup.panel.cityNote', { name: waiting.title })}
      >
        <Button asChild size="lg">
          <Link to="/settings/schedule" state={BACK}>
            {t('wakeup.panel.city')}
          </Link>
        </Button>
        {add(false)}
      </MainPanel>
    );
  }
  const key = items.length === 0 ? 'empty' : 'off';
  return (
    <MainPanel id="alarm" title={t(`wakeup.panel.${key}Title`)} note={t(`wakeup.panel.${key}Note`)}>
      {add(true)}
    </MainPanel>
  );
}

function AlarmRow({
  item,
  alarms,
  ctx,
}: {
  item: AlarmListItem;
  alarms: Alarms;
  ctx: RingContext;
}) {
  const { t, locale } = ctx;
  const switchTo = useSwitchAlarm();
  const { alarm, title, at, on } = item;
  const event = alarm?.linked_event_id ? alarms.events.get(alarm.linked_event_id) : undefined;
  // Jadwalnya dihapus atau sudah lewat: sakelar "nyala" akan berbohong, jadi yang tampil jalan ke
  // formulirnya.
  const broken = alarm?.time_mode === 'linked_event' && at === null;
  const needsCity = alarm?.time_mode === 'linked_prayer' && !alarms.hasLocation;
  const clock = at
    ? formatClock(at, ctx.timeZone, locale)
    : alarm?.alarm_time
      ? formatWallClock(alarm.alarm_time, locale)
      : '–';

  const about = !alarm
    ? describeMoment(
        'event',
        { anchor: 'start', offset: -(item.lead ?? 0) },
        t,
        t('wakeup.meeting'),
      )
    : broken && event
      ? t('wakeup.eventOver')
      : describeAlarm(alarm, event, locale, t);
  // Yang tidak menyebut harinya sendiri: alarm rapat, alarm jadwal, dan alarm sekali.
  const named = alarm?.time_mode === 'linked_prayer' || (alarm?.repeat_days.length ?? 0) > 0;
  const note = [about, on && at && !named ? ringDay(at, ctx) : null].filter(Boolean).join(', ');

  return (
    <ListRow
      lead={<span className={cn('text-base font-medium', on && 'text-foreground')}>{clock}</span>}
      title={
        <Link
          to={alarm ? `/wakeup/${alarm.id}` : `/schedule/meeting/${item.id}`}
          state={BACK}
          className={cn('wrap-break-word', ROW_LINK_CLASS, !on && 'text-muted-foreground')}
        >
          {title}
        </Link>
      }
      note={
        needsCity ? (
          <>
            {note}. {t('wakeup.needsCity')}{' '}
            <Link
              to="/settings/schedule"
              state={BACK}
              className="relative z-10 inline-block py-1 font-medium text-foreground underline underline-offset-4"
            >
              {t('wakeup.panel.city')}
            </Link>
          </>
        ) : (
          note
        )
      }
      control={
        alarm && !broken ? (
          <Switch
            className="z-10"
            checked={on}
            aria-label={t('wakeup.toggle', { label: title })}
            onCheckedChange={(next) => switchTo(item, next, ctx)}
          />
        ) : (
          <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
        )
      }
    />
  );
}
