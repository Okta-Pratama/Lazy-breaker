import { activeMute, type AlarmListItem, type AlarmMute } from '@lazy-breaker/core';
import { Button, cn, ROW_LINK_CLASS, Section, Skeleton, Switch } from '@lazy-breaker/ui';
import { Bell, BellOff, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { formatClock, formatWallClock, useNow } from '@/features/schedule';
import { CARD_CLASS, SCENE_BUTTON } from '@/shared/card';
import { RowArrow } from '@/shared/RowArrow';
import type { BackState } from '@/shared/use-back-to';
import { describeAlarm, describeMoment } from '../lib/describe';
import { formatRing, ringDay, untilRing, type RingContext } from '../lib/format';
import { useAlarms, useSetMute, useSwitchAlarm, useWakeSettings, type Alarms } from '../lib/hooks';
import { muteText } from '../lib/mute-text';
import { AlarmHero } from './AlarmHero';
import { MuteSheet } from './MuteSheet';
import { WakeHistory } from './WakeHistory';
import { WakePermissionNotice } from './WakePermissionNotice';

const BACK: BackState = { back: '/guard' };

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

  return (
    <>
      {mute ? (
        <MutedHero mute={mute} alarms={alarms} ctx={ctx} onUndo={() => void setMute(null)} />
      ) : (
        <NextHero alarms={alarms} ctx={ctx} onMute={() => setOpen(true)} />
      )}
      <WakePermissionNotice />
      {alarms.items.length > 0 ? (
        <Section
          id="alarm-list"
          title={t('wakeup.title')}
          className={CARD_CLASS}
          headerClassName="[&>h2]:flex-[1_1_3rem]"
          action={
            <Link
              to="/wakeup/new"
              className="relative inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-sky outline-none before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
              {t('wakeup.add')}
            </Link>
          }
        >
          <ul className="divide-y">
            {alarms.items.map((item) => (
              <AlarmRow key={item.id} item={item} alarms={alarms} ctx={ctx} />
            ))}
          </ul>
          <WakeHistory now={now} />
        </Section>
      ) : (
        <WakeHistory now={now} alone />
      )}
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

/** Dibungkam: sampai kapan, dan alarm mana yang pertama berbunyi sesudahnya. */
function MutedHero({
  mute,
  alarms,
  ctx,
  onUndo,
}: {
  mute: AlarmMute;
  alarms: Alarms;
  ctx: RingContext;
  onUndo: () => void;
}) {
  const { t } = ctx;
  const again = mute.until ? alarms.nextAfter(new Date(mute.until)) : null;
  return (
    <AlarmHero
      title={t('wakeup.mute.active')}
      note={
        <>
          <p>{muteText(mute, ctx)}.</p>
          {again ? <p>{t('wakeup.mute.again', { when: formatRing(again, ctx) })}</p> : null}
        </>
      }
      dial={again ?? ctx.now}
      timeZone={ctx.timeZone}
    >
      <Button variant="outline" className={cn(SCENE_BUTTON, 'whitespace-nowrap')} onClick={onUndo}>
        <Bell aria-hidden="true" strokeWidth={1.75} />
        {t('wakeup.mute.undo')}
      </Button>
    </AlarmHero>
  );
}

function NextHero({
  alarms,
  ctx,
  onMute,
}: {
  alarms: Alarms;
  ctx: RingContext;
  onMute: () => void;
}) {
  const { t, locale, timeZone, now } = ctx;
  const { items, next } = alarms;
  if (next?.at) {
    return (
      <AlarmHero
        figure
        label={t('wakeup.nextAlarm')}
        title={formatClock(next.at, timeZone, locale)}
        note={
          <>
            <p className="text-base font-medium wrap-break-word text-foreground">
              {next.title}, {ringDay(next.at, ctx)}
            </p>
            <p>{untilRing(next.at, ctx)}</p>
          </>
        }
        dial={next.at}
        timeZone={timeZone}
        sleep={alarms.sleepOf(next.at)}
      >
        <Button
          variant="outline"
          className={cn(SCENE_BUTTON, 'whitespace-nowrap')}
          onClick={onMute}
        >
          <BellOff aria-hidden="true" strokeWidth={1.75} />
          {t('wakeup.mute.short')}
        </Button>
      </AlarmHero>
    );
  }
  const waiting = alarms.hasLocation
    ? undefined
    : items.find((i) => i.on && i.alarm?.time_mode === 'linked_prayer');
  if (waiting) {
    return (
      <AlarmHero
        title={t('wakeup.panel.cityTitle')}
        note={t('wakeup.panel.cityNote', { name: waiting.title })}
        dial={now}
        timeZone={timeZone}
      >
        <Button asChild>
          <Link to="/settings/prayer" state={BACK}>
            {t('wakeup.panel.city')}
          </Link>
        </Button>
      </AlarmHero>
    );
  }
  const key = items.length === 0 ? 'empty' : 'off';
  return (
    <AlarmHero
      title={t(`wakeup.panel.${key}Title`)}
      note={t(`wakeup.panel.${key}Note`)}
      dial={now}
      timeZone={timeZone}
    >
      {key === 'empty' ? (
        <Button asChild>
          <Link to="/wakeup/new">
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('wakeup.add')}
          </Link>
        </Button>
      ) : null}
    </AlarmHero>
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
    <li className="relative flex flex-wrap items-center gap-x-3 gap-y-1 py-3.5 sm:gap-x-4">
      <span
        className={cn(
          'min-w-18 text-[1.625rem] leading-none font-semibold tracking-tight tabular-nums',
          !on && 'font-medium text-muted-foreground',
        )}
      >
        {clock}
      </span>
      <div className="min-w-0 flex-[1_1_5rem]">
        <Link
          to={alarm ? `/wakeup/${alarm.id}` : `/schedule/meeting/${item.id}`}
          state={BACK}
          className={cn(
            'leading-snug font-medium wrap-break-word',
            ROW_LINK_CLASS,
            !on && 'text-muted-foreground',
          )}
        >
          {title}
        </Link>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {needsCity ? (
            <>
              {note}. {t('wakeup.needsCity')}{' '}
              <Link
                to="/settings/prayer"
                state={BACK}
                className="relative z-10 inline-block py-1 font-medium text-foreground underline underline-offset-4"
              >
                {t('wakeup.panel.city')}
              </Link>
            </>
          ) : (
            note
          )}
        </p>
      </div>
      {alarm && !broken ? (
        <Switch
          className="z-10"
          checked={on}
          aria-label={t('wakeup.toggle', { label: title })}
          onCheckedChange={(next) => switchTo(item, next, ctx)}
        />
      ) : (
        <RowArrow />
      )}
    </li>
  );
}
