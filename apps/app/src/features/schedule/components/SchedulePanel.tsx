import {
  addDays,
  detectConflicts,
  detectPrayerConflicts,
  splitConflicts,
  type LocalDay,
  type Occurrence,
} from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import {
  AGENDA_STEP,
  CALENDAR_SHOWS,
  readCalendar,
  writeCalendar,
  type CalendarAddress,
  type CalendarShow,
} from '../lib/calendar-address';
import {
  canCheckIn,
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
} from '../lib/hooks';
import { scheduleLink } from '../lib/prefill';
import { currentLocalDay, dayRange, daysRange, mondayOf } from '../lib/time';
import { CalendarNav } from './CalendarNav';
import { AgendaView, DayView, MonthView, WeekView, type ViewProps } from './CalendarViews';
import { ConflictSection, NEAR_DAYS } from './ConflictSection';
import { FirstSchedule } from './FirstSchedule';

/**
 * Tab "Jadwal" di Produktif: semua jadwal milikku. Tombolnya masuk ke `actions` di PC (sebaris dengan
 * tab) dan sebaris dengan tanggal di HP.
 */
export function SchedulePanel({ actions }: { actions: HTMLElement | null }) {
  const { t } = useTranslation();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow();
  // Tujuh kolom baru muat di layar lebar; di bawah itu "pekan" tampil sehari demi sehari.
  const wide = useMediaQuery('(min-width: 1024px)');
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const { show, day: chosen, days: agendaDays } = readCalendar(params);
  const go = (change: Partial<CalendarAddress>) =>
    setParams((current) => writeCalendar(current, change), { replace: true });
  const today = ctx ? currentLocalDay(now, ctx.timeZone, ctx.dayStart) : null;
  const focusDay = chosen ?? today;
  const setFocus = (day: LocalDay) => go({ day: day === today ? null : day });

  const range = useMemo(() => {
    if (!ctx || !focusDay) return null;
    if (show === 'agenda') return daysRange(focusDay, agendaDays, ctx.timeZone, ctx.dayStart);
    if (show === 'week') return daysRange(mondayOf(focusDay), 7, ctx.timeZone, ctx.dayStart);
    const first = `${focusDay.slice(0, 8)}01`;
    return daysRange(mondayOf(first), 42, ctx.timeZone, ctx.dayStart);
  }, [ctx, focusDay, show, agendaDays]);

  const occurrences = useMemo(
    () => (rows && ctx && range ? computeAll(rows, ctx, range) : []),
    [rows, ctx, range],
  );

  const conflicts = useMemo(() => {
    if (!rows || !ctx || !today) return null;
    const days = ctx.settings.conflictLookaheadDays;
    const all = computeAll(rows, ctx, daysRange(today, days, ctx.timeZone, ctx.dayStart));
    const busy = all.filter((o) => o.kind !== 'prayer');
    const pairs = detectConflicts(all);
    const prayers = detectPrayerConflicts(
      all.filter((o) => o.kind === 'prayer'),
      busy,
    );
    const limit = dayRange(addDays(today, NEAR_DAYS), ctx.timeZone, ctx.dayStart).start;
    return {
      ...splitConflicts({ pairs, prayers }, limit),
      busy,
      keys: new Set(pairs.flatMap((c) => c.overlaps.flatMap((o) => [o.a.key, o.b.key]))),
    };
  }, [rows, ctx, today]);

  const checkins = useMemo(() => checkinIndex(rows?.checkins ?? []), [rows]);

  if (!rows || !ctx || !today || !focusDay) {
    return <Skeleton className="h-64 w-full" aria-busy="true" />;
  }

  const here = `${pathname}${search}`;
  const dayOf = (o: Occurrence) => currentLocalDay(o.start, ctx.timeZone, ctx.dayStart);
  const viewProps: ViewProps = {
    occurrences,
    checkins,
    now,
    timeZone: ctx.timeZone,
    dayOf,
    canCheckIn: (o) => canCheckIn(o, ctx),
    today,
    conflicting: conflicts?.keys ?? new Set(),
    here,
  };
  // Jam tidur dibuat otomatis saat pendaftaran, jadi belum berarti pengguna membuat jadwal.
  const first = !rows.events.some((e) => e.kind !== 'sleep') && rows.meetings.length === 0;
  const controls = (
    <div className="flex shrink-0 items-center gap-2 max-[339px]:w-full lg:gap-3">
      <SelectField
        hideLabel
        className="max-[339px]:flex-1"
        label={t('schedule.viewLabel')}
        value={show}
        onChange={(next) => go({ show: next as CalendarShow, days: AGENDA_STEP })}
      >
        {CALENDAR_SHOWS.map((v) => (
          <option key={v} value={v}>
            {t(`schedule.views.${v === 'week' && !wide ? 'day' : v}`)}
          </option>
        ))}
      </SelectField>
      {/* Di HP cukup tanda tambah supaya tanggalnya tetap sebaris; saat masih kosong, tombolnya sudah
          ada di ajakannya. */}
      {first ? null : (
        <Button asChild size={wide ? 'default' : 'icon'}>
          <Link
            to={scheduleLink(chosen ? { day: chosen } : {})}
            state={{ back: here } satisfies BackState}
            aria-label={t('schedule.add')}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {wide ? t('schedule.addShort') : null}
          </Link>
        </Button>
      )}
    </div>
  );

  if (first && occurrences.length === 0) {
    // Tanpa jadwal dan tanpa waktu sholat, kalender kosong hanya mengulang ajakannya.
    return <FirstSchedule today={today} here={here} />;
  }

  return (
    <div>
      {wide && actions ? createPortal(controls, actions) : null}
      {first ? <FirstSchedule today={today} here={here} className="mb-10" /> : null}
      {/* Layar 320px tidak muat sebaris: tanggal di atas, pilihan tampilan di bawahnya. */}
      <div className="mb-3 flex items-center justify-between gap-2 max-[339px]:flex-wrap lg:mb-4">
        <CalendarNav
          unit={show === 'week' ? (wide ? 'week' : 'day') : show}
          focusDay={focusDay}
          onNavigate={setFocus}
          onToday={focusDay === today ? undefined : () => go({ day: null })}
          wide={wide}
        />
        {wide ? null : controls}
      </div>

      <div>
        {show === 'agenda' ? (
          <>
            <AgendaView {...viewProps} firstDay={focusDay} days={agendaDays} />
            <Button
              variant="outline"
              size="lg"
              className="mt-10 max-lg:w-full"
              onClick={() => go({ days: agendaDays + AGENDA_STEP })}
            >
              {t('schedule.loadMore', { days: AGENDA_STEP })}
            </Button>
          </>
        ) : show === 'month' ? (
          <MonthView {...viewProps} selected={focusDay} onSelect={setFocus} />
        ) : wide ? (
          <WeekView {...viewProps} focusDay={focusDay} />
        ) : (
          <DayView {...viewProps} day={focusDay} />
        )}
      </div>

      {conflicts ? (
        <ConflictSection
          near={conflicts.near}
          later={conflicts.later}
          busy={conflicts.busy}
          dayOf={(o) => dayRange(dayOf(o), ctx.timeZone, ctx.dayStart)}
          timeZone={ctx.timeZone}
          here={here}
        />
      ) : null}
    </div>
  );
}
