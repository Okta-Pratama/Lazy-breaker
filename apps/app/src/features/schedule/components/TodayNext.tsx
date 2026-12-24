import type { Occurrence } from '@lazy-breaker/core';
import { Button, Section } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Fold } from '@/shared/Fold';
import { canCheckIn } from '../lib/hooks';
import { formatClock } from '../lib/time';
import type { TodaySchedule } from '../lib/use-today';
import { OccurrenceItem } from './OccurrenceItem';

/** Daftar pendek dulu; sisanya dibuka dengan satu ketukan (gaya-desain §1). */
const SHORT_LIST = 5;

/** Yang masih akan datang hari ini, lalu yang sudah lewat dalam lipatan. */
export function TodayNext({ today }: { today: TodaySchedule }) {
  const { t, i18n } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const { ctx, now, upcoming, past, prayer } = today;
  // Menyembunyikan satu baris saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const hidden = showAll || upcoming.length <= SHORT_LIST + 1 ? 0 : upcoming.length - SHORT_LIST;
  const unmarked = past.filter((o) => canCheckIn(o, ctx) && !today.checkins.has(o.key)).length;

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
  const row = (o: Occurrence) => (
    <OccurrenceItem
      key={o.key}
      occurrence={o}
      checkin={today.checkins.get(o.key)}
      now={now}
      timeZone={ctx.timeZone}
      showCheckin={canCheckIn(o, ctx)}
      view="today"
      notes={notes(o)}
    />
  );

  return (
    <Section
      id="next-title"
      title={t('today.next')}
      action={
        <Button asChild variant="link" size="link" className="lg:hidden">
          <Link to="/schedule/new" aria-label={t('schedule.add')}>
            <Plus aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
            {t('schedule.addShort')}
          </Link>
        </Button>
      }
    >
      {upcoming.length === 0 ? (
        <p className="py-4 text-[15px] text-muted-foreground lg:py-3">
          {t(past.length > 0 ? 'today.allPast' : 'today.addFirst')}
        </p>
      ) : (
        <ul className="divide-y">{upcoming.slice(0, upcoming.length - hidden).map(row)}</ul>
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
            {unmarked > 0 ? `, ${t('today.pastOpen', { count: unmarked })}` : ''}
          </Fold>
          {showPast ? <ul className="divide-y border-t">{past.map(row)}</ul> : null}
        </>
      ) : null}
      {ctx.location ? null : (
        <Link
          to="/settings/schedule"
          className="flex min-h-11 items-center border-t py-2 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {t('today.noLocation')}
        </Link>
      )}
    </Section>
  );
}
