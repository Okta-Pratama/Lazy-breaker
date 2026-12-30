import { Button, cn, Section } from '@lazy-breaker/ui';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUiSettings, useUpdateUiSettings } from '@/app/data/ui-settings';
import { Fold } from '@/shared/Fold';
import { TODAY_CARD } from '@/shared/today-card';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import { useUndoableAction } from '@/shared/use-undoable';
import { canCheckIn } from '../lib/hooks';
import { formatClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import type { TodaySchedule } from '../lib/use-today';
import { OccurrenceItem } from './OccurrenceItem';
import { PastItem } from './PastItem';

/** Di HP lebih pendek, supaya Tugas di bawahnya terlihat tanpa menggulir jauh. */
const SHORT_LIST = { phone: 4, wide: 6 } as const;
const BACK: BackState = { back: '/' };

/** Kegiatan berikutnya, yang sudah lewat di balik tombolnya, dan waktu sholat sebaris (About #262). */
export function TodayNext({ today }: { today: TodaySchedule }) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const wide = useMediaQuery('(min-width: 64rem)');
  const { ctx, now, upcoming, past } = today;
  const limit = SHORT_LIST[wide ? 'wide' : 'phone'];
  // Menyembunyikan satu baris saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const hidden = showAll || upcoming.length <= limit + 1 ? 0 : upcoming.length - limit;

  return (
    <Section
      id="next-title"
      title={t('today.next')}
      className={TODAY_CARD}
      action={
        past.length > 0 ? (
          <Button
            variant="link"
            size="link"
            aria-expanded={showPast}
            onClick={() => setShowPast((v) => !v)}
          >
            {t('today.past', { count: past.length })}
            <ChevronDown
              aria-hidden="true"
              className={cn('transition-transform', showPast && 'rotate-180')}
              strokeWidth={1.75}
            />
          </Button>
        ) : null
      }
    >
      {showPast ? <PastList today={today} /> : null}
      {upcoming.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          {t(past.length > 0 ? 'today.allPast' : 'today.addFirst')}
        </p>
      ) : (
        <ul className="divide-y">
          {upcoming.slice(0, upcoming.length - hidden).map((o) => (
            <OccurrenceItem
              key={o.key}
              occurrence={o}
              checkin={today.checkins.get(o.key)}
              now={now}
              timeZone={ctx.timeZone}
              showCheckin={canCheckIn(o, ctx)}
              view="today"
              notes={o.start >= today.dayEnd ? [t('today.tomorrow')] : []}
              back="/"
            />
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <Fold open={false} onToggle={() => setShowAll(true)}>
          {t('today.showMore', { count: hidden })}
        </Fold>
      ) : null}
      <Prayers today={today} />
      <PrayerHint today={today} />
      <Link
        to="/schedule"
        className="-mb-1 flex min-h-11 items-center justify-between gap-4 border-t text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        {t('today.seeSchedule')}
        <ChevronRight aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
      </Link>
    </Section>
  );
}

/** Sholat yang belum lewat, cukup sebaris: jamnya sama hampir tiap hari. Yang terdekat berwarna biru. */
function Prayers({ today }: { today: TodaySchedule }) {
  const { t, i18n } = useTranslation();
  const { prayers, prayer, ctx, dayEnd } = today;
  if (prayers.length === 0) return null;
  const warning =
    prayer && !prayer.hasGap
      ? t(prayer.inSleep ? 'today.prayerInSleep' : 'today.prayerNoGap')
      : null;
  return (
    <div className="border-t py-3">
      <ul aria-label={t('today.prayers')} className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {prayers.map((o, i) => (
          <li
            key={o.key}
            className={cn('tabular-nums', i === 0 ? 'text-sky' : 'text-muted-foreground')}
          >
            {o.title}{' '}
            <span className={cn('font-medium', i > 0 && 'text-foreground')}>
              {formatClock(o.start, ctx.timeZone, i18n.language)}
            </span>
            {o.start >= dayEnd ? ` ${t('today.tomorrow').toLocaleLowerCase(i18n.language)}` : null}
            {o.key === prayer?.key && warning ? `, ${warning}` : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PastList({ today }: { today: TodaySchedule }) {
  const { t } = useTranslation();
  const { save } = useCheckin();
  const undoable = useUndoableAction();
  const [failed, setFailed] = useState(false);
  const { past, checkins, ctx } = today;
  const unmarked = past.filter((o) => canCheckIn(o, ctx) && !checkins.has(o.key));

  function markAll() {
    setFailed(false);
    undoable(t('undo.markedDone', { count: unmarked.length }), ['checkins'], async () => {
      for (const o of unmarked) await save(o, 'done');
    }).catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  }

  return (
    <div className="mb-3 border-b pb-2">
      <ul className="py-1">
        {past.map((o) => (
          <PastItem
            key={o.key}
            occurrence={o}
            checkin={checkins.get(o.key)}
            timeZone={ctx.timeZone}
            checkable={canCheckIn(o, ctx)}
          />
        ))}
      </ul>
      {unmarked.length > 1 ? (
        <Button size="sm" variant="outline" className="mb-4" onClick={markAll}>
          {t('schedule.checkin.markAll')}
        </Button>
      ) : null}
      {failed ? (
        <p role="alert" className="pb-4 text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </div>
  );
}

/** Sekali ditutup tidak muncul lagi: tidak semua orang membutuhkan waktu sholat. */
function PrayerHint({ today }: { today: TodaySchedule }) {
  const { t } = useTranslation();
  const { ui, row } = useUiSettings();
  const update = useUpdateUiSettings();
  const { location, settings } = today.ctx;
  if (location || !settings.prayer.enabled || !row || ui.prayerHintDismissed) return null;
  return (
    <div className="flex items-center gap-2">
      <Link
        to="/settings/prayer"
        state={BACK}
        className="flex min-h-12 min-w-0 flex-1 items-center py-2 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        {t('today.noLocation')}
      </Link>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-3 text-muted-foreground"
        aria-label={t('today.noLocationDismiss')}
        onClick={() => update(() => ({ prayerHintDismissed: true }))}
      >
        <X aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
      </Button>
    </div>
  );
}
