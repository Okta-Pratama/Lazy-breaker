import {
  addDays,
  detectConflicts,
  detectPrayerConflicts,
  splitConflicts,
  type LocalDay,
  type Occurrence,
} from '@lazy-breaker/core';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { CalendarDays, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { SelectField } from '@/shared/SelectField';
import { useMediaQuery } from '@/shared/use-media-query';
import { useStringList } from '@/shared/use-string-list';
import { CalendarNav } from './CalendarNav';
import { AgendaView, DayView, MonthView, WeekView, type ViewProps } from './CalendarViews';
import { ConflictSection, NEAR_DAYS } from './ConflictSection';
import {
  canCheckIn,
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
} from '../lib/hooks';
import { currentLocalDay, dayRange, daysRange, mondayOf } from '../lib/time';

type View = 'week' | 'agenda' | 'month';
const VIEWS: readonly View[] = ['week', 'agenda', 'month'];
/** `?show=agenda`. Nama `view` sudah dipakai tab Produktif. */
const SHOW_PARAM = 'show';
/** Agenda dibuka sepekan demi sepekan; 30 hari sekaligus sampai 25 layar panjangnya (T44). */
const AGENDA_STEP = 7;

/**
 * Tab "Jadwal" di Produktif: semua jadwal milikku. Tombolnya masuk ke `actions` di PC (sebaris dengan
 * tab) dan sebaris dengan tanggal di HP.
 */
export function SchedulePanel({ actions }: { actions: HTMLElement | null }) {
  const { t } = useTranslation();
  const emptyHighlights = useStringList('schedule.emptyHighlights');
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow();
  // Tujuh kolom baru muat di layar lebar; di bawah itu "pekan" tampil sehari demi sehari.
  const wide = useMediaQuery('(min-width: 1024px)');
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.find((v) => v === params.get(SHOW_PARAM)) ?? 'week';
  const today = ctx ? currentLocalDay(now, ctx.timeZone, ctx.dayStart) : null;
  const [focus, setFocus] = useState<LocalDay | null>(null);
  const [agendaDays, setAgendaDays] = useState(AGENDA_STEP);
  const focusDay = focus ?? today;

  const range = useMemo(() => {
    if (!ctx || !focusDay) return null;
    if (view === 'agenda') return daysRange(focusDay, agendaDays, ctx.timeZone, ctx.dayStart);
    if (view === 'week') return daysRange(mondayOf(focusDay), 7, ctx.timeZone, ctx.dayStart);
    const first = `${focusDay.slice(0, 8)}01`;
    return daysRange(mondayOf(first), 42, ctx.timeZone, ctx.dayStart);
  }, [ctx, focusDay, view, agendaDays]);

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
  };
  const hasEvents = rows.events.some((e) => e.is_active) || rows.meetings.length > 0;
  const showView = (next: string) =>
    setParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === 'week') params.delete(SHOW_PARAM);
        else params.set(SHOW_PARAM, next);
        return params;
      },
      { replace: true },
    );
  const controls = (
    <div className="flex shrink-0 items-center gap-2 max-[339px]:w-full lg:gap-3">
      <SelectField
        hideLabel
        className="max-[339px]:flex-1"
        label={t('schedule.viewLabel')}
        value={view}
        onChange={showView}
      >
        {VIEWS.map((v) => (
          <option key={v} value={v}>
            {t(`schedule.views.${v === 'week' && !wide ? 'day' : v}`)}
          </option>
        ))}
      </SelectField>
      {/* Di HP cukup tanda tambah supaya tanggalnya tetap sebaris. */}
      <Button asChild size={wide ? 'default' : 'icon'}>
        <Link to="/schedule/new" aria-label={t('schedule.add')}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {wide ? t('schedule.addShort') : null}
        </Link>
      </Button>
    </div>
  );
  const nav = (
    <CalendarNav
      unit={view === 'week' ? (wide ? 'week' : 'day') : view}
      focusDay={focusDay}
      onNavigate={setFocus}
      onToday={focusDay === today ? undefined : () => setFocus(null)}
      wide={wide}
    />
  );

  if (!hasEvents && occurrences.length === 0) {
    // Tanpa jadwal dan tanpa waktu sholat, kalender kosong hanya mengulang ajakannya.
    return (
      <EmptyState
        icon={CalendarDays}
        title={t('schedule.emptyTitle')}
        description={t('schedule.emptyDescription')}
        highlights={emptyHighlights}
        action={{ label: t('schedule.action'), onClick: () => void navigate('/schedule/new') }}
      />
    );
  }

  return (
    <div>
      {wide && actions ? createPortal(controls, actions) : null}
      {/* Layar 320px tidak muat sebaris: tanggal di atas, pilihan tampilan di bawahnya. */}
      <div className="mb-3 flex items-center justify-between gap-2 max-[339px]:flex-wrap lg:mb-4">
        {nav}
        {wide ? null : controls}
      </div>

      <div>
        {view === 'agenda' ? (
          <>
            <AgendaView {...viewProps} firstDay={focusDay} days={agendaDays} />
            <Button
              variant="outline"
              size="lg"
              className="mt-10 max-lg:w-full"
              onClick={() => setAgendaDays((days) => days + AGENDA_STEP)}
            >
              {t('schedule.loadMore', { days: AGENDA_STEP })}
            </Button>
          </>
        ) : view === 'month' ? (
          <MonthView {...viewProps} selected={focusDay} onSelect={setFocus} />
        ) : wide ? (
          <WeekView {...viewProps} focusDay={focusDay} />
        ) : (
          <DayView {...viewProps} day={focusDay} />
        )}
      </div>

      {conflicts && hasEvents ? (
        <ConflictSection
          near={conflicts.near}
          later={conflicts.later}
          busy={conflicts.busy}
          dayOf={(o) => dayRange(dayOf(o), ctx.timeZone, ctx.dayStart)}
          timeZone={ctx.timeZone}
        />
      ) : null}
    </div>
  );
}
