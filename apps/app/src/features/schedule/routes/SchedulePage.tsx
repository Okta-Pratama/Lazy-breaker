import {
  addDays,
  detectConflicts,
  detectPrayerConflicts,
  splitConflicts,
  type LocalDay,
  type Occurrence,
} from '@lazy-breaker/core';
import { Button, ButtonCap, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { CalendarDays, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { useMediaQuery } from '@/shared/use-media-query';
import { useStringList } from '@/shared/use-string-list';
import { CalendarNav } from '../components/CalendarNav';
import {
  AgendaView,
  DayView,
  MonthView,
  WeekView,
  type ViewProps,
} from '../components/CalendarViews';
import { ConflictSection, NEAR_DAYS } from '../components/ConflictSection';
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
/** Agenda dibuka sepekan demi sepekan; 30 hari sekaligus sampai 25 layar panjangnya (T44). */
const AGENDA_STEP = 7;

export function Component() {
  const { t } = useTranslation();
  const emptyHighlights = useStringList('schedule.emptyHighlights');
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow();
  // Tujuh kolom baru muat di layar lebar; di bawah itu "pekan" tampil sehari demi sehari.
  const wide = useMediaQuery('(min-width: 1024px)');
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.find((v) => v === params.get('view')) ?? 'week';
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
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-6 h-11 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </div>
    );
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
  const hasEvents = rows.events.some((e) => e.is_active);
  const nav =
    view === 'agenda' ? null : (
      <CalendarNav
        unit={view === 'month' ? 'month' : wide ? 'week' : 'day'}
        focusDay={focusDay}
        onNavigate={setFocus}
        className={wide ? undefined : 'mt-6 mb-2'}
      />
    );

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('schedule.title')}
        actions={
          <div className="flex items-center gap-1 lg:gap-4">
            {/* Di HP cukup ikon supaya judul dan tombolnya muat satu baris. */}
            <Button
              asChild
              size="lg"
              variant="outline"
              className="max-lg:w-11 max-lg:border-transparent max-lg:bg-transparent max-lg:px-0"
            >
              <Link to="/settings/schedule" aria-label={t('schedule.settings.link')}>
                <Settings2 aria-hidden="true" className="size-5 lg:hidden" strokeWidth={1.75} />
                <span className="max-lg:hidden">{t('common.settings')}</span>
              </Link>
            </Button>
            <Button asChild size="lg">
              <Link to="/schedule/new" aria-label={t('schedule.add')}>
                {t(wide ? 'schedule.add' : 'schedule.addShort')}
                <ButtonCap move="turn">
                  <Plus strokeWidth={2} />
                </ButtonCap>
              </Link>
            </Button>
          </div>
        }
      />

      {!hasEvents ? (
        <div className="mt-6">
          <EmptyState
            icon={CalendarDays}
            title={t('schedule.emptyTitle')}
            description={t('schedule.emptyDescription')}
            highlights={emptyHighlights}
            action={{ label: t('schedule.action'), onClick: () => void navigate('/schedule/new') }}
          />
        </div>
      ) : null}

      {/* Tanpa jadwal dan tanpa waktu sholat, kalender kosong hanya mengulang pesan di atas. */}
      {!hasEvents && occurrences.length === 0 ? null : (
        <>
          <div className="mt-6 flex items-center justify-between gap-6 max-sm:*:first:flex-1">
            <ChoiceGroup
              name="schedule-view"
              legend={t('schedule.viewLabel')}
              variant="tabs"
              value={view}
              onChange={(v) =>
                setParams((p) => ({ ...Object.fromEntries(p), view: v }), { replace: true })
              }
              options={VIEWS.map((v) => ({
                value: v,
                labelKey: `schedule.views.${v === 'week' && !wide ? 'day' : v}`,
              }))}
            />
            <div className="flex items-center gap-6 empty:hidden">
              {focusDay === today ? null : (
                <Button variant="link" size="link" onClick={() => setFocus(null)}>
                  {t('schedule.todayButton')}
                </Button>
              )}
              {wide ? nav : null}
            </div>
          </div>
          {wide ? null : nav}

          <div className={wide || view === 'agenda' ? 'mt-6' : undefined}>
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
        </>
      )}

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
