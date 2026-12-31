import {
  addDays,
  groupSteps,
  type LocalDay,
  type Occurrence,
  type RowOf,
  type ScheduleItem,
} from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { detailHref } from '../lib/links';
import { formatClock, formatDay, mondayOf } from '../lib/time';
import type { TrailStep } from './DayTrail';
import { OccurrenceItem } from './OccurrenceItem';
import { useOccurrenceMarks, type Mark } from '../lib/use-marks';
import { MarkLegend, OccurrenceMarks } from './OccurrenceMarks';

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
  /** Alamat tampilan ini, supaya Kembali dari sebuah jadwal pulang ke tanggal yang sama. */
  here: string;
}

type DayGroups = ReadonlyMap<LocalDay, Occurrence[]>;

function groupByDay(
  occurrences: readonly Occurrence[],
  dayOf: (o: Occurrence) => LocalDay,
): DayGroups {
  const map = new Map<LocalDay, Occurrence[]>();
  for (const o of occurrences) {
    const day = dayOf(o);
    map.set(day, [...(map.get(day) ?? []), o]);
  }
  return map;
}

/** Jalannya sudah dilalui sampai kejadian terakhir yang sudah dimulai. */
function trailSteps(items: readonly Occurrence[], now: Date): TrailStep[] {
  const reached = items.findLastIndex((o) => o.start <= now);
  return items.map((o, i) => {
    const here = !o.allDay && o.start <= now && o.end > now;
    return {
      side: i % 2 === 0 ? 'left' : 'right',
      first: i === 0,
      last: i === items.length - 1,
      walkedIn: i <= reached,
      walkedOut: i < reached || (i === reached && !here),
      here,
      small: o.kind === 'prayer',
    };
  });
}

/** Kejadian satu hari dalam baris-baris tanpa kotak. */
function DayRows({
  items,
  props,
  trail = false,
  children,
}: {
  items: readonly Occurrence[];
  props: ViewProps;
  /** Barisnya disambung jalan setapak. */
  trail?: boolean;
  children?: ReactNode;
}) {
  const marksOf = useOccurrenceMarks();
  const steps = trail ? trailSteps(items, props.now) : [];
  return (
    <ul className={trail ? '@container' : undefined}>
      {items.map((o, i) => (
        <OccurrenceItem
          key={o.key}
          occurrence={o}
          checkin={props.checkins.get(o.key)}
          now={props.now}
          timeZone={props.timeZone}
          showCheckin={props.canCheckIn(o)}
          conflict={props.conflicting.has(o.key)}
          view="day"
          marks={marksOf(o)}
          trail={steps[i]}
          back={props.here}
        />
      ))}
      {children}
    </ul>
  );
}

/** Arti ikon di `items`; tidak tampil bila tidak ada ikonnya. */
function Legend({ items }: { items: readonly Occurrence[] }) {
  const marksOf = useOccurrenceMarks();
  return <MarkLegend marks={items.flatMap(marksOf)} />;
}

function NoEvents() {
  const { t } = useTranslation();
  return <p className="py-3 text-sm text-muted-foreground">{t('schedule.noEvents')}</p>;
}

/** Satu hari penuh: tampilan utama di HP (03 §3.1). */
export function DayView(props: ViewProps & { day: LocalDay }) {
  const { i18n } = useTranslation();
  const items = groupByDay(props.occurrences, props.dayOf).get(props.day) ?? [];
  return (
    <section aria-label={formatDay(props.day, i18n.language)}>
      {items.length === 0 ? <NoEvents /> : <DayRows items={items} props={props} trail />}
      <div className="mt-4 empty:hidden">
        <Legend items={items} />
      </div>
    </section>
  );
}

/** Agenda: hari yang punya jadwal dalam rentang, dikelompokkan per hari (03 §3.1). */
export function AgendaView(props: ViewProps & { firstDay: LocalDay; days: number }) {
  const { t, i18n } = useTranslation();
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
    <div className="flex flex-col gap-10">
      {days.map((day) => {
        const items = groups.get(day) ?? [];
        return (
          // Di PC tanggalnya punya kolom sendiri, jadi barisnya tidak melebar sampai tepi (T27).
          <section
            key={day}
            aria-labelledby={`day-${day}`}
            className="lg:grid lg:grid-cols-[200px_minmax(0,40rem)] lg:gap-x-14"
          >
            <div className="mb-1 flex flex-wrap items-baseline gap-x-2 lg:block lg:pt-3">
              <h2
                id={`day-${day}`}
                className="text-base leading-snug font-semibold tracking-tight lg:text-base"
              >
                {formatDay(day, i18n.language)}
              </h2>
              {day === props.today ? (
                <p className="text-sm font-medium text-sky">{t('schedule.todayButton')}</p>
              ) : null}
            </div>
            <DayRows items={items.filter((o) => o.kind !== 'prayer')} props={props}>
              <PrayerRow prayers={items.filter((o) => o.kind === 'prayer')} props={props} />
            </DayRows>
          </section>
        );
      })}
      <div className="empty:hidden">
        <Legend items={days.flatMap((day) => groups.get(day) ?? [])} />
      </div>
    </div>
  );
}

/** Lima waktu sholat sehari dalam satu baris, supaya kegiatannya tidak tenggelam (T44). */
function PrayerRow({ prayers, props }: { prayers: readonly Occurrence[]; props: ViewProps }) {
  const { t, i18n } = useTranslation();
  if (prayers.length === 0) return null;
  return (
    <li className="flex gap-x-4 py-2 text-sm text-muted-foreground">
      <span className="w-12 shrink-0">{t('schedule.settings.prayer.title')}</span>
      <span className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 tabular-nums">
        {prayers.map((o) => (
          <span key={o.key} className="whitespace-nowrap">
            {o.title} {formatClock(o.start, props.timeZone, i18n.language)}
          </span>
        ))}
      </span>
    </li>
  );
}

type Tone = 'mandatory' | 'normal' | 'now';

/** Yang wajib hadir bergaris biru tua, sisanya abu, yang sedang berjalan biru (T59). */
const LINE: Record<Tone, string> = {
  mandatory: 'border-foreground',
  normal: 'border-tick-off',
  now: 'border-sky',
};

/** Pekan di layar lebar: tujuh kolom tanpa kotak, hanya hari ini yang berlatar putih. */
export function WeekView(props: ViewProps & { focusDay: LocalDay }) {
  const { t, i18n } = useTranslation();
  const marksOf = useOccurrenceMarks();
  const groups = groupByDay(props.occurrences, props.dayOf);
  const monday = mondayOf(props.focusDay);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  return (
    <div>
      <div className="-mx-1.5 grid grid-cols-7 gap-1 xl:-mx-2">
        {days.map((day) => {
          const isToday = day === props.today;
          return (
            <section
              key={day}
              aria-label={formatDay(day, i18n.language)}
              aria-current={isToday ? 'date' : undefined}
              className={cn(
                'min-h-[27.5rem] min-w-0 rounded-xl px-1.5 pt-3 pb-2 xl:px-2',
                isToday && 'bg-card',
              )}
            >
              <p
                aria-hidden="true"
                className="mb-3 flex items-baseline gap-2 text-sm text-muted-foreground"
              >
                <span className={cn(isToday && 'font-medium text-sky')}>
                  {formatDay(day, i18n.language, 'weekday')}
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {Number(day.slice(8, 10))}
                </span>
              </p>
              <ul>
                {groupSteps(groups.get(day) ?? []).map((item) => (
                  <WeekItem
                    key={item.type === 'single' ? item.occurrence.key : item.key}
                    item={item}
                    props={props}
                    marks={item.type === 'single' ? marksOf(item.occurrence) : []}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-10 gap-y-2">
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          {(['mandatory', 'normal', 'now'] as const).map((tone) => (
            <li key={tone} className={cn('border-l-[3px] pl-2 leading-none', LINE[tone])}>
              {t(`schedule.legend.${tone}`)}
            </li>
          ))}
        </ul>
        <Legend items={props.occurrences} />
      </div>
    </div>
  );
}

function WeekItem({
  item,
  props,
  marks,
}: {
  item: ScheduleItem;
  props: ViewProps;
  marks: readonly Mark[];
}) {
  const { t, i18n } = useTranslation();
  const single = item.type === 'single' ? item.occurrence : null;
  const parts = item.type === 'single' ? [item.occurrence] : item.steps;
  const { start, end } = item.type === 'single' ? item.occurrence : item;
  const allDay = single?.allDay ?? false;
  const time = allDay ? t('schedule.allDay') : formatClock(start, props.timeZone, i18n.language);
  const title = single?.title ?? t('schedule.steps.title');
  const href =
    item.type === 'single'
      ? detailHref(item.occurrence)
      : `/schedule/routine/${item.anchorEventId}`;
  const name = href ? (
    <Link to={href} state={{ back: props.here } satisfies BackState} className="hover:underline">
      {title}
    </Link>
  ) : (
    title
  );

  if (single && (single.kind === 'prayer' || single.kind === 'sleep')) {
    return (
      <li className="mb-2 text-xs text-muted-foreground tabular-nums xl:text-sm">
        {time} {name}
      </li>
    );
  }
  const current = !allDay && start <= props.now && end > props.now;
  const status = single ? props.checkins.get(single.key)?.status : undefined;
  const mandatory = parts.some((o) => o.priority === 3);
  return (
    <li
      className={cn(
        'mb-3 border-l-[3px] pl-1.5 text-sm text-muted-foreground xl:pl-2',
        LINE[current ? 'now' : mandatory ? 'mandatory' : 'normal'],
      )}
    >
      <p className="tabular-nums">
        {time}
        <OccurrenceMarks marks={marks} />
        {status === 'done' ? (
          <Check
            role="img"
            aria-label={t('schedule.checkin.status.done')}
            className="ml-1 inline size-3.5 align-[-0.125em] text-foreground"
            strokeWidth={2}
          />
        ) : null}
      </p>
      <p className="text-sm leading-[1.35] font-medium text-pretty wrap-break-word text-foreground xl:text-sm">
        {name}
      </p>
      {item.type === 'steps' ? (
        <p>{t('schedule.steps.count', { count: item.steps.length })}</p>
      ) : null}
      {current ? <p className="font-medium text-sky">{t('schedule.legend.now')}</p> : null}
      {status && status !== 'done' ? <p>{t(`schedule.checkin.status.${status}`)}</p> : null}
      {parts.some((o) => props.conflicting.has(o.key)) ? (
        <p className="font-medium text-destructive">{t('schedule.conflicts.mark')}</p>
      ) : null}
    </li>
  );
}

const MAX_DOTS = 3;

/** Bulan: titik untuk kegiatan, ketuk hari untuk melihat isinya (03 §3.1). */
export function MonthView(
  props: ViewProps & { selected: LocalDay; onSelect: (day: LocalDay) => void },
) {
  const { t, i18n } = useTranslation();
  const groups = groupByDay(props.occurrences, props.dayOf);
  const month = props.selected.slice(0, 7);
  const gridStart = mondayOf(`${month}-01`);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  // Baris keenam sering seluruhnya milik bulan depan.
  const visible = cells.slice(35).some((day) => day.startsWith(month)) ? cells : cells.slice(0, 35);
  const selectedItems = groups.get(props.selected) ?? [];

  return (
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <div
          className="grid grid-cols-7 gap-1 text-center text-sm text-muted-foreground"
          aria-hidden="true"
        >
          {(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const).map((d) => (
            <span key={d}>{t(`schedule.weekdays.${d}`)}</span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {visible.map((day) => {
            // Sholat dan tidur ada tiap hari, jadi titiknya tidak memberi tahu apa-apa.
            const items = groupSteps(
              (groups.get(day) ?? []).filter((o) => o.kind !== 'prayer' && o.kind !== 'sleep'),
            );
            const mandatory = items.filter(
              (item) => item.type === 'single' && item.occurrence.priority === 3,
            ).length;
            const selected = props.selected === day;
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                aria-current={day === props.today ? 'date' : undefined}
                aria-label={t('schedule.monthCell', {
                  date: formatDay(day, i18n.language),
                  count: items.length,
                })}
                onClick={() => props.onSelect(day)}
                className={cn(
                  'flex min-h-12 flex-col items-center justify-center gap-1 rounded-md border border-transparent text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring lg:min-h-16',
                  day.startsWith(month) ? 'font-medium' : 'text-muted-foreground',
                  day === props.today && 'text-sky',
                  selected && 'border-primary bg-accent',
                )}
              >
                <span className="tabular-nums">{Number(day.slice(8, 10))}</span>
                <span className="flex h-1.5 gap-1">
                  {items.slice(0, MAX_DOTS).map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        'size-1.5 rounded-full',
                        i < mandatory ? 'bg-foreground' : 'bg-tick-off',
                      )}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <ul className="mt-4 flex flex-wrap gap-6 text-sm text-muted-foreground">
          {(['mandatory', 'normal'] as const).map((tone) => (
            <li key={tone} className="flex items-center gap-2 leading-none">
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.5 rounded-full',
                  tone === 'mandatory' ? 'bg-foreground' : 'bg-tick-off',
                )}
              />
              {t(`schedule.legend.${tone}`)}
            </li>
          ))}
        </ul>
      </div>
      <section aria-labelledby="month-day">
        <h2 id="month-day" className="mb-1 text-base leading-snug font-semibold tracking-tight">
          {formatDay(props.selected, i18n.language)}
        </h2>
        {selectedItems.length === 0 ? (
          <NoEvents />
        ) : (
          <DayRows items={selectedItems} props={props} />
        )}
        <div className="mt-4 empty:hidden">
          <Legend items={selectedItems} />
        </div>
      </section>
    </div>
  );
}
