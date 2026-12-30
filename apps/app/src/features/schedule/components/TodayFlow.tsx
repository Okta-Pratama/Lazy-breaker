import type { Occurrence } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { ChevronRight, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUiSettings, useUpdateUiSettings } from '@/app/data/ui-settings';
import { Fold } from '@/shared/Fold';
import { formatMinutes } from '@/shared/format-minutes';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import { useUndoableAction } from '@/shared/use-undoable';
import { canCheckIn } from '../lib/hooks';
import { formatClock, minutesUntil } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import type { TodaySchedule } from '../lib/use-today';
import { OccurrenceItem } from './OccurrenceItem';
import { PastItem } from './PastItem';
import { RailMark, RailRow } from './Rail';
import { TodayNow } from './TodayNow';

/** Di HP lebih pendek, supaya Tugas di bawahnya terlihat tanpa menggulir jauh. */
const SHORT_LIST = { phone: 4, wide: 8 } as const;
/** Jeda sependek ini hanya waktu berpindah, bukan waktu luang. */
const MIN_FREE_MINUTES = 15;
const BACK: BackState = { back: '/' };

/**
 * Alur hari (About #261): yang sudah lewat, yang sedang berjalan, lalu yang berikutnya, dalam satu
 * garis dari atas ke bawah. `action` dan `onTrack` milik modul lain, diteruskan ke panel sekarang.
 */
export function TodayFlow({
  today,
  action,
  onTrack,
}: {
  today: TodaySchedule;
  action?: ReactNode;
  onTrack?: (() => void) | undefined;
}) {
  const { t, i18n } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const wide = useMediaQuery('(min-width: 64rem)');
  const { ctx, main, next, now, upcoming, past, prayer } = today;
  const limit = SHORT_LIST[wide ? 'wide' : 'phone'];
  // Menyembunyikan satu baris saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const hidden = showAll || upcoming.length <= limit + 1 ? 0 : upcoming.length - limit;
  const shown = upcoming.slice(0, upcoming.length - hidden);
  // Saat luang, panelnya sendiri sudah menyebut sampai kapan.
  const free =
    main && next && next.start < today.dayEnd && !upcoming.some((o) => isRunning(o, now))
      ? minutesUntil(main.end, next.start)
      : 0;

  const notes = (o: Occurrence): string[] => {
    const list = o.start >= today.dayEnd ? [t('today.tomorrow')] : [];
    if (o.key !== prayer?.key || prayer.hasGap) return list;
    return [...list, t(prayer.inSleep ? 'today.prayerInSleep' : 'today.prayerNoGap')];
  };

  return (
    <div>
      {past.length > 0 ? (
        <>
          <RailRow>
            <Fold open={showPast} onToggle={() => setShowPast((v) => !v)}>
              {t('today.past', { count: past.length })}
            </Fold>
          </RailRow>
          {showPast ? <PastList today={today} /> : null}
        </>
      ) : null}
      <RailRow
        lead={
          <span className="block pt-5 font-semibold">
            {formatClock(now, ctx.timeZone, i18n.language)}
          </span>
        }
        mark={<RailMark dot="now" className="mt-5" />}
        className="pb-2"
      >
        <TodayNow today={today} action={action} onTrack={onTrack} />
      </RailRow>
      {free >= MIN_FREE_MINUTES ? (
        <RailRow>
          <p className="py-2 text-sm text-muted-foreground">
            {t('today.freeFor', { time: formatMinutes(free, t) })}
          </p>
        </RailRow>
      ) : null}
      <section aria-labelledby="next-title">
        <h2 id="next-title" className="sr-only">
          {t('today.next')}
        </h2>
        {upcoming.length === 0 ? (
          <RailRow mark={<span className="w-3.5 shrink-0" />}>
            <p className="py-3 text-sm text-muted-foreground">
              {t(past.length > 0 ? 'today.allPast' : 'today.addFirst')}
            </p>
          </RailRow>
        ) : (
          <ul>
            {shown.map((o, i) => (
              <OccurrenceItem
                key={o.key}
                occurrence={o}
                checkin={today.checkins.get(o.key)}
                now={now}
                timeZone={ctx.timeZone}
                showCheckin={canCheckIn(o, ctx)}
                view="today"
                notes={notes(o)}
                back="/"
                last={hidden === 0 && i === shown.length - 1}
              />
            ))}
          </ul>
        )}
        {hidden > 0 ? (
          <RailRow>
            <Fold open={false} onToggle={() => setShowAll(true)}>
              {t('today.showMore', { count: hidden })}
            </Fold>
          </RailRow>
        ) : null}
        <RailRow mark={<span className="w-3.5 shrink-0" />}>
          <PrayerHint today={today} />
          <Link
            to="/schedule"
            className="flex min-h-12 items-center justify-between gap-4 py-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            {t('today.seeSchedule')}
            <ChevronRight aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
          </Link>
        </RailRow>
      </section>
    </div>
  );
}

const isRunning = (o: Occurrence, now: Date) =>
  !o.allDay && o.kind !== 'prayer' && o.start <= now && o.end > now;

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
    <div className="mb-2">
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
