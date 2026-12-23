import { addDays, dayOfWeek, type LocalDay, type Occurrence, type RowOf } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { ChevronLeft, ChevronRight, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '@/shared/use-media-query';
import { formatClock, formatDay } from '../lib/time';
import { detailHref } from '../lib/links';
import { OccurrenceItem } from './OccurrenceItem';
import { Link } from 'react-router';

export interface ViewProps {
  occurrences: readonly Occurrence[];
  checkins: ReadonlyMap<string, RowOf<'checkins'>>;
  now: Date;
  timeZone: string;
  /** Tanggal kejadian lokal yang dipakai untuk mengelompokkan (batas hari pengguna). */
  dayOf: (occurrence: Occurrence) => LocalDay;
  canCheckIn: (occurrence: Occurrence) => boolean;
  today: LocalDay;
  /** Kunci kejadian yang bertabrakan dengan jadwal lain. */
  conflicting: ReadonlySet<string>;
}

function groupByDay(occurrences: readonly Occurrence[], dayOf: (o: Occurrence) => LocalDay) {
  const map = new Map<LocalDay, Occurrence[]>();
  for (const o of occurrences) {
    const day = dayOf(o);
    const list = map.get(day) ?? [];
    list.push(o);
    map.set(day, list);
  }
  return map;
}

export function DayList({
  day,
  items,
  props,
  heading = true,
}: {
  day: LocalDay;
  items: readonly Occurrence[];
  props: ViewProps;
  heading?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const headingId = `day-${day}`;
  return (
    <section aria-labelledby={heading ? headingId : undefined} className="flex flex-col gap-2">
      {heading ? (
        <h3 id={headingId} className="text-sm font-semibold">
          {formatDay(day, i18n.language)}
        </h3>
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('schedule.noEvents')}</p>
      ) : (
        <ul className="rounded-lg border bg-card px-2 sm:px-3">
          {items.map((o) => (
            <OccurrenceItem
              key={o.key}
              occurrence={o}
              checkin={props.checkins.get(o.key)}
              now={props.now}
              timeZone={props.timeZone}
              showCheckin={props.canCheckIn(o)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Agenda: hari yang punya jadwal dalam rentang, dikelompokkan per hari (03 §3.1). */
export function AgendaView(props: ViewProps & { firstDay: LocalDay; days: number }) {
  const { t } = useTranslation();
  const groups = groupByDay(props.occurrences, props.dayOf);
  const days = [...groups.keys()].filter((d) => d >= props.firstDay).sort();
  if (days.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('schedule.agendaEmpty', { days: props.days })}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {days.map((day) => (
        <DayList key={day} day={day} items={groups.get(day) ?? []} props={props} />
      ))}
    </div>
  );
}

function NavButtons({
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
  children,
}: {
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon" aria-label={prevLabel} onClick={onPrev}>
        <ChevronLeft aria-hidden="true" />
      </Button>
      <p className="text-sm font-semibold" aria-live="polite">
        {children}
      </p>
      <Button variant="ghost" size="icon" aria-label={nextLabel} onClick={onNext}>
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  );
}

/** Minggu: grid 7 hari di layar lebar, satu hari per geser di HP (03 §3.1). */
export function WeekView(
  props: ViewProps & {
    weekStart: LocalDay;
    focusDay: LocalDay;
    onNavigate: (day: LocalDay) => void;
  },
) {
  const { t, i18n } = useTranslation();
  const wide = useMediaQuery('(min-width: 1024px)');
  const groups = groupByDay(props.occurrences, props.dayOf);

  if (!wide) {
    const day = props.focusDay;
    return (
      <div>
        <NavButtons
          onPrev={() => props.onNavigate(addDays(day, -1))}
          onNext={() => props.onNavigate(addDays(day, 1))}
          prevLabel={t('schedule.prevDay')}
          nextLabel={t('schedule.nextDay')}
        >
          {formatDay(day, i18n.language)}
        </NavButtons>
        <DayList day={day} items={groups.get(day) ?? []} props={props} heading={false} />
      </div>
    );
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(props.weekStart, i));
  return (
    <div>
      <NavButtons
        onPrev={() => props.onNavigate(addDays(props.weekStart, -7))}
        onNext={() => props.onNavigate(addDays(props.weekStart, 7))}
        prevLabel={t('schedule.prevWeek')}
        nextLabel={t('schedule.nextWeek')}
      >
        {`${formatDay(days[0] ?? props.weekStart, i18n.language, 'short')} – ${formatDay(days[6] ?? props.weekStart, i18n.language, 'short')}`}
      </NavButtons>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((day) => (
          <section
            key={day}
            aria-label={formatDay(day, i18n.language)}
            aria-current={day === props.today ? 'date' : undefined}
            className={cn(
              'flex min-h-32 min-w-0 flex-col gap-1.5 rounded-lg border bg-card p-1.5 sm:min-h-44 sm:p-2',
              day === props.today && 'border-primary',
            )}
          >
            <h3
              className={cn(
                'rounded-md py-1 text-center text-xs font-semibold text-muted-foreground',
                day === props.today && 'bg-primary text-primary-foreground',
              )}
            >
              {formatDay(day, i18n.language, 'short')}
            </h3>
            <ul className="flex flex-col gap-1">
              {(groups.get(day) ?? []).map((o) => {
                const href = detailHref(o);
                const body = (
                  <>
                    <span className="flex items-center justify-between tabular-nums text-muted-foreground">
                      {formatClock(o.start, props.timeZone, i18n.language)}
                      {props.conflicting.has(o.key) ? (
                        <TriangleAlert
                          role="img"
                          aria-label={t('schedule.conflicts.mark')}
                          className="size-3.5 text-warning"
                        />
                      ) : null}
                    </span>
                    <span className="block truncate font-medium">{o.title}</span>
                  </>
                );
                return (
                  <li
                    key={o.key}
                    className={cn(
                      // Tanpa garis: blok berwarna lembut menurut jenis (tidur = langit, sholat = abu).
                      'rounded-md bg-sand-soft px-2 py-1.5 text-xs',
                      o.kind === 'prayer' && 'bg-secondary',
                      o.kind === 'sleep' && 'bg-sky-soft',
                    )}
                  >
                    {href ? (
                      <Link to={href} className="block hover:underline">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Bulan: titik per kategori, ketuk hari untuk agenda hari itu (03 §3.1). */
export function MonthView(
  props: ViewProps & {
    month: LocalDay; // tanggal 1 bulan yang ditampilkan
    selected: LocalDay;
    onSelect: (day: LocalDay) => void;
    onNavigate: (month: LocalDay) => void;
  },
) {
  const { t, i18n } = useTranslation();
  const groups = groupByDay(
    props.occurrences.filter((o) => o.kind !== 'prayer'),
    props.dayOf,
  );
  const monthStart = props.month;
  const leading = (dayOfWeek(monthStart) + 6) % 7; // Senin di kolom pertama
  const gridStart = addDays(monthStart, -leading);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const monthKey = monthStart.slice(0, 7);
  const { today } = props;
  const label = new Intl.DateTimeFormat(i18n.language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${monthStart}T12:00:00Z`));
  const shiftMonth = (delta: number) => {
    const d = new Date(`${monthStart}T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + delta, 1);
    return d.toISOString().slice(0, 10);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <NavButtons
          onPrev={() => props.onNavigate(shiftMonth(-1))}
          onNext={() => props.onNavigate(shiftMonth(1))}
          prevLabel={t('schedule.prevMonth')}
          nextLabel={t('schedule.nextMonth')}
        >
          {label}
        </NavButtons>
        <div
          className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground"
          aria-hidden="true"
        >
          {(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const).map((d) => (
            <span key={d}>{t(`schedule.weekdays.${d}`)}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day) => {
            const items = groups.get(day) ?? [];
            const categories = [...new Set(items.map((o) => o.category))].slice(0, 3);
            const inMonth = day.slice(0, 7) === monthKey;
            return (
              <button
                key={day}
                type="button"
                aria-pressed={props.selected === day}
                aria-label={t('schedule.monthCell', {
                  date: formatDay(day, i18n.language),
                  count: items.length,
                })}
                onClick={() => props.onSelect(day)}
                className={cn(
                  'flex min-h-12 flex-col items-center gap-1 rounded-md border p-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  !inMonth && 'text-muted-foreground/50',
                  props.selected === day && 'border-primary bg-accent text-accent-foreground',
                  day === today && 'font-bold',
                )}
              >
                <span>{Number(day.slice(8, 10))}</span>
                <span className="flex gap-0.5">
                  {categories.map((c) => (
                    <span
                      key={c}
                      className={cn(
                        'size-1.5 rounded-full',
                        CATEGORY_DOT[c] ?? 'bg-muted-foreground',
                      )}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <DayList
        day={props.selected}
        items={groupByDay(props.occurrences, props.dayOf).get(props.selected) ?? []}
        props={props}
      />
    </div>
  );
}

const CATEGORY_DOT: Record<string, string> = {
  kuliah: 'bg-sky-500',
  kerja: 'bg-amber-500',
  pribadi: 'bg-emerald-500',
  olahraga: 'bg-rose-500',
  ibadah: 'bg-teal-500',
  organisasi: 'bg-orange-500',
  tidur: 'bg-violet-500',
};
