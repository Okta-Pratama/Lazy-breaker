import type { Occurrence } from '@lazy-breaker/core';
import { Button, Section } from '@lazy-breaker/ui';
import { ChevronRight, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUiSettings, useUpdateUiSettings } from '@/app/data/ui-settings';
import { Fold } from '@/shared/Fold';
import type { BackState } from '@/shared/use-back-to';
import { useUndoableAction } from '@/shared/use-undoable';
import { canCheckIn } from '../lib/hooks';
import { formatClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import type { TodaySchedule } from '../lib/use-today';
import { OccurrenceItem } from './OccurrenceItem';
import { PastItem } from './PastItem';

/** Daftar pendek dulu; sisanya dibuka dengan satu ketukan (gaya-desain §1). */
const SHORT_LIST = 5;
const BACK: BackState = { back: '/' };

/** Yang masih akan datang hari ini, lalu yang sudah lewat dalam lipatan. */
export function TodayNext({ today }: { today: TodaySchedule }) {
  const { t, i18n } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const { ctx, now, upcoming, past, prayer } = today;
  // Menyembunyikan satu baris saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const hidden = showAll || upcoming.length <= SHORT_LIST + 1 ? 0 : upcoming.length - SHORT_LIST;

  const notes = (o: Occurrence): string[] => {
    const list = o.start >= today.dayEnd ? [t('today.tomorrow')] : [];
    if (o.key !== prayer?.key) return list;
    if (prayer.gap) {
      const clock = (at: Date) => formatClock(at, ctx.timeZone, i18n.language);
      const { start, end } = prayer.gap;
      return [...list, t('today.prayerGap', { start: clock(start), end: clock(end) })];
    }
    return [...list, t(prayer.inSleep ? 'today.prayerInSleep' : 'today.prayerNoGap')];
  };

  return (
    <Section
      id="next-title"
      title={t('today.next')}
      action={
        <>
          {/* Di PC tombol tambah ada di kepala halaman. */}
          <Button asChild variant="link" size="link" className="lg:hidden">
            <Link to="/schedule/new" state={BACK} aria-label={t('schedule.add')}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('today.add')}
            </Link>
          </Button>
          <Button asChild variant="link" size="link" className="max-lg:hidden">
            <Link to="/schedule">{t('today.seeSchedule')}</Link>
          </Button>
        </>
      }
    >
      {upcoming.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground lg:py-3">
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
              notes={notes(o)}
              back="/"
            />
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <Fold open={false} onToggle={() => setShowAll(true)} className="border-t">
          {t('today.showMore', { count: hidden })}
        </Fold>
      ) : null}
      {past.length > 0 ? (
        <>
          <Fold open={showPast} onToggle={() => setShowPast((v) => !v)} className="border-t">
            {t('today.past', { count: past.length })}
          </Fold>
          {showPast ? <PastList today={today} /> : null}
        </>
      ) : null}
      <PrayerHint today={today} />
      <Link
        to="/schedule"
        className="flex min-h-12 items-center justify-between gap-4 border-t py-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset lg:hidden"
      >
        {t('today.seeSchedule')}
        <ChevronRight aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
      </Link>
    </Section>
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
    <div className="border-t">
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
    <div className="flex items-center gap-2 border-t">
      <Link
        to="/settings/productivity"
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
