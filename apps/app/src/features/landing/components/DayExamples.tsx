import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRupiah } from '@/features/finance';
import { formatMinutes } from '@/shared/format-minutes';
import { Gauge, Ruler } from '@/shared/Ruler';
import { useMediaQuery } from '@/shared/use-media-query';
import { useDayTime } from '../lib/day-clock';
import { clockText, type StopKey } from '../lib/day-line';

/*
 * Cuplikan tiap fitur, digambar dengan HTML supaya ikut tema dan bahasa (About #82). Isinya contoh.
 * Semuanya mengikuti jarum: soal terjawab, timer berjalan, dan belanja tercatat saat jarumnya lewat.
 */

/** Lazy Guard tidak ada di sini: contohnya panel yang bisa dicoba (`GuardDemo`). */
export type ExampleKey = Exclude<StopKey, 'guard'> | 'coach';

const clock = (hour: number, minute = 0) => hour * 60 + minute;
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

/** Deretan garis pendek untuk hitungan kecil, mis. soal ke-2 dari 3. */
function Count({ on, total }: { on: number; total: number }) {
  return (
    <span className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn('h-4 w-0.5', i < on ? 'bg-tick' : 'bg-tick-off')} />
      ))}
    </span>
  );
}

const SUM = [17, 26] as const;
const ANSWER = String(SUM[0] + SUM[1]);
const QUESTIONS = 3;

function WakeExample() {
  const { t } = useTranslation();
  const typed = useDayTime((m) => (m < clock(5, 40) ? 0 : m < clock(5, 50) ? 1 : 2));
  const solved = useDayTime((m) => m >= clock(6));
  return (
    <div>
      <p className="flex items-center gap-3 text-[min(2.5rem,9.7vw)] leading-none font-bold whitespace-nowrap tabular-nums lg:gap-4 lg:text-[4rem]">
        {SUM[0]} + {SUM[1]} =
        <span className="inline-flex h-[1.4em] w-[1.9em] items-center justify-center rounded-md border-2 border-foreground bg-card lg:h-[1.25em]">
          {ANSWER.slice(0, typed)}
        </span>
      </p>
      <p className="mt-5 flex items-center gap-3 text-[15px] text-muted-foreground">
        <Count on={solved ? QUESTIONS : QUESTIONS - 1} total={QUESTIONS} />
        {solved
          ? t('landing.examples.alarmOff')
          : t('landing.examples.question', { current: QUESTIONS, total: QUESTIONS })}
      </p>
    </div>
  );
}

const ROUTINE = [
  { key: 'shower', minutes: 15 },
  { key: 'breakfast', minutes: 20 },
  { key: 'leave', minutes: 25 },
] as const;
const ROUTINE_START = clock(7);
const ROUTINE_TOTAL = ROUTINE.reduce((sum, item) => sum + item.minutes, 0);
/** Menit tempat satu persiapan berganti ke yang berikutnya. */
const ROUTINE_TURNS = new Set([0, 15, 35, ROUTINE_TOTAL]);

function RoutineExample() {
  const { t } = useTranslation();
  const passed = useDayTime((m) => Math.floor(clamp(m - ROUTINE_START, ROUTINE_TOTAL)));
  return (
    <div>
      <Ruler
        ticks={Array.from({ length: ROUTINE_TOTAL + 1 }, (_, i) => ({
          height: ROUTINE_TURNS.has(i) ? 48 : i % 5 === 0 ? 28 : 18,
          className: i <= passed && passed > 0 ? 'bg-tick' : 'bg-tick-off',
        }))}
      />
      <div
        className="mt-3 grid text-[15px]"
        style={{ gridTemplateColumns: ROUTINE.map((item) => `${item.minutes}fr`).join(' ') }}
      >
        {ROUTINE.map((item) => (
          <div key={item.key} className="min-w-0">
            <p className="font-semibold">{t(`landing.examples.${item.key}`)}</p>
            <p className="text-sm text-muted-foreground">{formatMinutes(item.minutes, t)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Coretan tangan: empat piring bertumpuk dan satu yang sedang ditaruh atau diambil. */
const PLATES = [
  'M14.7 92.3C36.5 88.1 78.5 89.1 99.2 91C95.5 99.7 78.5 102 57.3 102.1C36.5 102.1 19.5 99.5 16.2 91.2',
  'M15.5 78C36.2 74.2 78.2 73.8 100.2 76C95.2 85.5 78.2 87.5 56.4 87.2C36.2 87.6 19.2 85.4 14.5 77.2',
  'M16.1 62.1C37.4 58 79.4 58 99.8 62.4C96.4 69.5 79.4 72.6 58.6 72.9C37.4 72.6 20.4 70.3 16.9 61.4',
  'M16.3 47.8C37.2 44.5 79.2 43.5 101.3 46.2C96.2 54.5 79.2 58.6 57.5 58C37.2 57 20.2 55.1 16.8 47.2',
  'M24.8 21.6C45 17.4 87 13.2 108.2 13.9C104 22.4 87 30 65.9 29.4C45 28 28 30.1 24.3 23.1',
  'M121 12C129.5 19.5 129 34 118.6 42.6M118 42.9L119.4 34.2M118 42.9L126.6 41.4',
];

function WorkspaceExample() {
  const { t } = useTranslation();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const drawn = useDayTime((m) => Math.round(clamp((m - clock(9)) / 70, 1) * 120) / 20);
  return (
    <div className="rounded-sm border bg-card text-[15px] leading-snug">
      <p className="border-b px-4 py-3 font-semibold">{t('landing.examples.noteTitle')}</p>
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[8.5rem_minmax(0,1fr)]">
        <p className="border-r px-4 py-4 font-semibold">{t('landing.examples.noteCue')}</p>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3 px-4 py-4">
          <p className="min-w-0 flex-[1_1_9rem] text-muted-foreground">
            {t('landing.examples.noteBody')}
          </p>
          <svg
            viewBox="8 6 126 102"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-24 w-auto shrink-0"
          >
            {PLATES.map((path, i) => (
              <path
                key={path}
                d={path}
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={calm ? 0 : 1 - clamp(drawn - i, 1)}
                // Ujung garis yang belum digambar tetap tampak sebagai titik karena ujungnya bulat.
                opacity={calm || drawn > i ? 1 : 0}
              />
            ))}
          </svg>
        </div>
      </div>
      <p className="border-t px-4 py-3 text-muted-foreground">
        {t('landing.examples.noteSummary')}
      </p>
    </div>
  );
}

function Row({ time, title, children }: { time: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex gap-4 py-3">
      <span className="w-11 shrink-0 text-muted-foreground tabular-nums">{time}</span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </div>
  );
}

function ScheduleExample() {
  const { t, i18n } = useTranslation();
  const time = (hour: number, minute = 0) => clockText(clock(hour, minute), i18n.language);
  const guidance = t('landing.examples.guidance');
  const meeting = t('landing.examples.meeting');
  return (
    <div className="divide-y border-y text-[15px] leading-snug">
      <Row time={time(10, 30)} title={guidance} />
      <Row time={time(11)} title={meeting}>
        <p className="mt-1 text-sm text-destructive">
          {t('schedule.conflicts.pair', { a: meeting, b: guidance })}
        </p>
      </Row>
      <Row time={time(11, 52)} title={t('landing.examples.prayer')} />
    </div>
  );
}

const FOOD = { limit: 900_000, before: 296_000, lunch: 32_000 };
const TRANSPORT = { limit: 400_000, used: 210_000 };

function FinanceExample() {
  const { t } = useTranslation();
  const paid = useDayTime((m) => m >= clock(13, 20));
  const used = FOOD.before + (paid ? FOOD.lunch : 0);
  const left = (amount: number) => t('finance.today.left', { amount: formatRupiah(amount) });
  return (
    <div>
      <Gauge
        label={t('landing.examples.food')}
        text={left(FOOD.limit - used)}
        value={used}
        limit={FOOD.limit}
      >
        <span className={cn('tabular-nums transition-opacity duration-200', !paid && 'opacity-0')}>
          {t('landing.examples.lunch')} {formatRupiah(-FOOD.lunch)}
        </span>
      </Gauge>
      <Gauge
        label={t('landing.examples.transport')}
        text={left(TRANSPORT.limit - TRANSPORT.used)}
        value={TRANSPORT.used}
        limit={TRANSPORT.limit}
      />
    </div>
  );
}

const FOCUS = { start: clock(14, 30), minutes: 90, block: 30, reward: 10 };
/** Satu garis = dua menit, supaya 90 menit tetap renggang di HP. */
const FOCUS_TICK = 2;

function timerText(totalSeconds: number): string {
  const part = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  return [hours, Math.floor(totalSeconds / 60) % 60, totalSeconds % 60].map(part).join(':');
}

function FocusExample() {
  const { t } = useTranslation();
  const seconds = useDayTime((m) => Math.floor(clamp((m - FOCUS.start) * 60, FOCUS.minutes * 60)));
  const minutes = seconds / 60;
  const running = seconds > 0 && minutes < FOCUS.minutes;
  const earned = Math.floor(minutes / FOCUS.block) * FOCUS.reward;
  return (
    <div>
      <p className="flex items-center gap-2.5 text-[15px] font-semibold">
        <span className={cn('size-2.5 rounded-full', running ? 'bg-sky' : 'bg-tick-off')} />
        {t('landing.examples.task')}
      </p>
      <p className="mt-2 mb-5 text-[min(3.25rem,15vw)] leading-none font-bold tabular-nums lg:text-[5.5rem]">
        {timerText(seconds)}
      </p>
      <Ruler
        ticks={Array.from({ length: FOCUS.minutes / FOCUS_TICK + 1 }, (_, i) => {
          const minute = i * FOCUS_TICK;
          return {
            height: minute % FOCUS.block === 0 ? 32 : 18,
            className: minute < minutes ? 'bg-tick' : 'bg-tick-off',
          };
        })}
      />
      <p
        className={cn(
          'mt-3 text-[15px] text-muted-foreground tabular-nums',
          earned > 0 && 'font-semibold text-foreground',
        )}
      >
        {t('landing.examples.earned', { count: earned })}
      </p>
    </div>
  );
}

function TeamExample() {
  const { t } = useTranslation();
  const since = useDayTime((m) => Math.floor(clamp(m - clock(16, 30), 119)));
  const people = [
    { name: 'Sari', task: 'poster', note: formatMinutes(42 + since, t), running: true },
    { name: 'Bimo', task: 'invitation', note: t('landing.examples.done'), running: false },
    { name: 'Dewi', task: 'sponsor', note: t('landing.examples.notStarted'), running: false },
  ];
  return (
    <div className="divide-y border-y text-[15px] leading-snug">
      {people.map((person) => (
        <div key={person.name} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
          <span className="w-12 shrink-0 font-semibold">{person.name}</span>
          <span className="min-w-0 flex-[1_1_7rem]">{t(`landing.examples.${person.task}`)}</span>
          <span className="text-muted-foreground tabular-nums">
            {person.running ? (
              <span className="mr-2 inline-block size-2 rounded-full bg-sky align-middle" />
            ) : null}
            {person.note}
          </span>
        </div>
      ))}
    </div>
  );
}

const PAGES = { before: 48, after: 68, total: 212 };

function BookExample() {
  const { t } = useTranslation();
  const marked = useDayTime((m) => m >= clock(18, 50));
  const page = useDayTime((m) =>
    Math.round(PAGES.before + clamp((m - clock(18, 30)) / 80, 1) * (PAGES.after - PAGES.before)),
  );
  return (
    <div>
      <p className="text-xl leading-relaxed text-pretty lg:text-2xl lg:leading-relaxed">
        {t('landing.examples.quote')}{' '}
        <span
          className={cn(
            // Margin negatif menebus padding, supaya baris yang disorot tetap rata kiri.
            '-mx-0.5 box-decoration-clone bg-linear-to-r from-foreground/14 to-foreground/14 bg-no-repeat px-0.5 font-semibold transition-[background-size] duration-250 ease-out',
            marked ? 'bg-size-[100%_100%]' : 'bg-size-[0%_100%]',
          )}
        >
          {t('landing.examples.quoteMarked')}
        </span>
      </p>
      <Gauge
        label=""
        text={t('landing.examples.page', { page, total: PAGES.total })}
        value={page}
        limit={PAGES.total}
      />
    </div>
  );
}

const SLEEP = { from: clock(22, 30), hours: 7, wake: clock(5, 30) };

function SleepExample() {
  const { i18n } = useTranslation();
  return (
    <div>
      <Ruler
        ticks={Array.from({ length: SLEEP.hours * 6 + 1 }, (_, i) => ({
          height: (SLEEP.from + i * 10) % 60 === 0 ? 24 : 14,
          className: 'bg-tick-off',
        }))}
        labels={[
          { at: 0, text: clockText(SLEEP.from, i18n.language) },
          { at: 1, text: clockText(SLEEP.wake, i18n.language) },
        ]}
      />
    </div>
  );
}

/** Senin sampai Minggu, satu garis = 30 menit fokus. */
const WEEK = [3, 5, 4, 6, 5, 2, 1];
const MONDAY = Date.UTC(2026, 0, 5);
const DAY_MS = 86_400_000;

function CoachExample() {
  const { t, i18n } = useTranslation();
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short', timeZone: 'UTC' });
  const total = WEEK.reduce((sum, blocks) => sum + blocks, 0) * FOCUS.block;
  return (
    <div>
      <div className="grid grid-cols-7">
        {WEEK.map((blocks, i) => (
          <div key={i}>
            <div className="flex gap-[3px] lg:gap-1.5">
              {Array.from({ length: blocks }, (_, block) => (
                <span key={block} className="h-7 w-0.5 bg-tick" />
              ))}
            </div>
            <p className="mt-2 text-[13px] text-muted-foreground">
              {weekday.format(MONDAY + i * DAY_MS)}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[15px] font-semibold">
        {t('landing.examples.week', { total: formatMinutes(total, t) })}
      </p>
      <p className="mt-1 text-[15px] text-muted-foreground">{t('landing.examples.advice')}</p>
    </div>
  );
}

const EXAMPLES: Record<ExampleKey, () => ReactNode> = {
  wakeup: WakeExample,
  routine: RoutineExample,
  workspace: WorkspaceExample,
  schedule: ScheduleExample,
  finance: FinanceExample,
  focus: FocusExample,
  team: TeamExample,
  books: BookExample,
  sleep: SleepExample,
  coach: CoachExample,
};

export function DayExample({ stop }: { stop: ExampleKey }) {
  const Example = EXAMPLES[stop];
  return <Example />;
}
