import {
  addDays,
  dayOfWeek,
  detectConflicts,
  detectPrayerConflicts,
  type LocalDay,
  type Occurrence,
} from '@lazy-breaker/core';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { CalendarDays, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { AgendaView, MonthView, WeekView, type ViewProps } from '../components/CalendarViews';
import { ConflictList } from '../components/ConflictList';
import {
  canCheckIn,
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
} from '../lib/hooks';
import { currentLocalDay, dayRange, daysRange } from '../lib/time';
import { useStringList } from '@/shared/use-string-list';

type View = 'week' | 'agenda' | 'month';
const VIEWS: readonly View[] = ['week', 'agenda', 'month'];
const AGENDA_DAYS = 30;

function mondayOf(day: LocalDay): LocalDay {
  return addDays(day, -((dayOfWeek(day) + 6) % 7));
}

export function Component() {
  const { t } = useTranslation();
  const emptyHighlights = useStringList('schedule.emptyHighlights');
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.find((v) => v === params.get('view')) ?? 'week';
  const today = ctx ? currentLocalDay(now, ctx.timeZone, ctx.dayStart) : null;
  const [focus, setFocus] = useState<LocalDay | null>(null);
  const focusDay = focus ?? today;

  const range = useMemo(() => {
    if (!ctx || !focusDay) return null;
    if (view === 'agenda') return daysRange(focusDay, AGENDA_DAYS, ctx.timeZone, ctx.dayStart);
    if (view === 'week') return daysRange(mondayOf(focusDay), 7, ctx.timeZone, ctx.dayStart);
    const first = `${focusDay.slice(0, 8)}01`;
    return daysRange(mondayOf(first), 42, ctx.timeZone, ctx.dayStart);
  }, [ctx, focusDay, view]);

  const occurrences = useMemo(
    () => (rows && ctx && range ? computeAll(rows, ctx, range) : []),
    [rows, ctx, range],
  );

  const conflicts = useMemo(() => {
    if (!rows || !ctx || !today) return null;
    const lookahead = daysRange(
      today,
      ctx.settings.conflictLookaheadDays,
      ctx.timeZone,
      ctx.dayStart,
    );
    const all = computeAll(rows, ctx, lookahead);
    const busy = all.filter((o) => o.kind !== 'prayer');
    const pairs = detectConflicts(all);
    return {
      busy,
      pairs,
      keys: new Set(pairs.flatMap((c) => c.overlaps.flatMap((o) => [o.a.key, o.b.key]))),
      prayers: detectPrayerConflicts(
        all.filter((o) => o.kind === 'prayer'),
        busy,
      ),
    };
  }, [rows, ctx, today]);

  const checkins = useMemo(() => checkinIndex(rows?.checkins ?? []), [rows]);

  if (!rows || !ctx || !today || !focusDay) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-64 w-full" />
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

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('schedule.title')}
        description={t('schedule.subtitle')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/settings/schedule" aria-label={t('schedule.settings.link')}>
                <Settings2 aria-hidden="true" strokeWidth={1.75} />
                {/* Di HP cukup ikon supaya tombol header muat satu baris. */}
                <span className="hidden sm:inline">{t('common.settings')}</span>
              </Link>
            </Button>
            <Button asChild>
              <Link to="/schedule/new">
                <Plus aria-hidden="true" strokeWidth={1.75} />
                {t('schedule.add')}
              </Link>
            </Button>
          </>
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
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <ChoiceGroup
              name="schedule-view"
              legend={t('schedule.viewLabel')}
              variant="tabs"
              value={view}
              onChange={(v) =>
                setParams((p) => ({ ...Object.fromEntries(p), view: v }), { replace: true })
              }
              options={VIEWS.map((v) => ({ value: v, labelKey: `schedule.views.${v}` }))}
            />
            {focusDay !== today ? (
              <Button variant="outline" size="sm" onClick={() => setFocus(null)}>
                {t('schedule.todayButton')}
              </Button>
            ) : null}
          </div>

          <div className="mt-4">
            {view === 'agenda' ? (
              <AgendaView {...viewProps} firstDay={focusDay} days={AGENDA_DAYS} />
            ) : view === 'week' ? (
              <WeekView
                {...viewProps}
                weekStart={mondayOf(focusDay)}
                focusDay={focusDay}
                onNavigate={setFocus}
              />
            ) : (
              <MonthView
                {...viewProps}
                month={`${focusDay.slice(0, 8)}01`}
                selected={focusDay}
                onSelect={setFocus}
                onNavigate={setFocus}
              />
            )}
          </div>
        </>
      )}

      {conflicts && hasEvents ? (
        <section aria-labelledby="conflicts-title" className="mt-10">
          <h2 id="conflicts-title" className="mb-3 text-lg font-semibold">
            {t('schedule.conflicts.title')}
          </h2>
          {conflicts.pairs.length + conflicts.prayers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('schedule.conflicts.none', { days: ctx.settings.conflictLookaheadDays })}
            </p>
          ) : (
            <ConflictList
              conflicts={conflicts.pairs}
              prayers={conflicts.prayers}
              busy={conflicts.busy}
              dayOf={(o) => dayRange(dayOf(o), ctx.timeZone, ctx.dayStart)}
              timeZone={ctx.timeZone}
            />
          )}
        </section>
      ) : null}
    </div>
  );
}
