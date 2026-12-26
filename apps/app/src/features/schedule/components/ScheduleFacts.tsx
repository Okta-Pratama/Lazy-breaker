import { soundModeFor, type LocalDay, type Occurrence, type RowOf } from '@lazy-breaker/core';
import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import {
  AlarmClock,
  Bell,
  ChevronRight,
  Flag,
  Footprints,
  Lock,
  MapPin,
  Vibrate,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useGuardSettings } from '@/app/data/guard-settings';
import type { BackState } from '@/shared/use-back-to';
import { describeEffects, describeReminders, type Effect } from '../lib/describe';
import { normalizeLink } from '../lib/meetings';
import { clockPlus, formatWallClock, shortClock } from '../lib/time';
import { useEventAlarm } from '../lib/use-marks';

/** Alarm yang ditawarkan bila tidak ada persiapan. */
const ALARM_BEFORE = -10;

const EFFECT_ICONS: Record<Effect['kind'], LucideIcon> = {
  must: Flag,
  flexible: Flag,
  locks: Lock,
  silent: VolumeX,
  vibrate: Vibrate,
};

/**
 * Yang terjadi pada jadwal ini, satu kalimat per baris. Pilihan yang dibiarkan bawaannya tidak
 * disebut. Baris berpanah membuka halaman terkait: alarmnya, dan persiapannya.
 */
export function ScheduleFacts({
  event,
  occurrence,
  steps,
  partOf,
  day,
  state,
}: {
  event: RowOf<'events'>;
  occurrence: Occurrence | null;
  /** Persiapan sebelum jadwal ini, urut. */
  steps: readonly RowOf<'events'>[];
  /** Bila ini sendiri sebuah langkah persiapan: jadwal utamanya. */
  partOf: RowOf<'events'> | undefined;
  /** Tanggal yang sedang dibuka. */
  day: LocalDay;
  /** Halaman ini, untuk tombol Kembali di tujuannya. */
  state: BackState;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const silence = useGuardSettings()?.autoSilence;
  const alarm = useEventAlarm(event.id);
  const isStep = event.kind === 'step';
  const isSleep = event.kind === 'sleep';
  const timed = !event.all_day && !isStep;
  const sound = silence?.enabled && occurrence ? soundModeFor(occurrence, silence) : null;
  const clock = (minutes: number) =>
    formatWallClock(clockPlus(shortClock(event.start_time ?? '00:00'), minutes), locale);
  const prepare = steps[0]?.anchor_offset_minutes ?? 0;
  // Bangun tidur, langkah persiapan pertama, atau sebentar sebelum mulai.
  const ring = isSleep ? 0 : prepare || ALARM_BEFORE;
  const newAlarm = new URLSearchParams([
    ['event', event.id],
    ['anchor', isSleep ? 'end' : 'start'],
    ['offset', String(ring)],
  ]);

  return (
    <ul className="max-w-2xl divide-y border-y">
      <Fact icon={Bell}>{describeReminders(event.reminder_offsets, locale, t)}</Fact>
      {describeEffects({ priority: event.priority, guard: event.guard_mode, sound }, t).map(
        ({ kind, text }) => (
          <Fact key={kind} icon={EFFECT_ICONS[kind]}>
            {text}
          </Fact>
        ),
      )}
      {event.location ? <Place text={event.location} /> : null}
      {partOf ? (
        <Fact icon={Footprints} to={`/schedule/routine/${partOf.id}?date=${day}`} state={state}>
          {t('schedule.detail.partOf', { title: partOf.title })}
        </Fact>
      ) : null}
      {timed && !isSleep ? (
        <Fact
          icon={Footprints}
          to={`/schedule/routine/${event.id}?date=${day}`}
          state={state}
          note={
            steps.length > 0 ? steps.map((s) => s.title).join(', ') : t('schedule.steps.explain')
          }
        >
          {steps.length > 0
            ? t('schedule.steps.from', { time: clock(prepare) })
            : t('schedule.steps.create')}
        </Fact>
      ) : null}
      {timed && alarm !== undefined ? (
        <Fact
          icon={AlarmClock}
          to={alarm ? `/wakeup/${alarm.id}` : `/wakeup/new?${newAlarm.toString()}`}
          state={state}
          note={alarm ? alarm.label : null}
        >
          {alarm
            ? t('schedule.form.marks.alarm')
            : t(isSleep ? 'schedule.detail.wakeAlarm' : 'schedule.detail.alarm', {
                time: clock(isSleep ? event.duration_minutes : ring),
              })}
        </Fact>
      ) : null}
    </ul>
  );
}

/** Alamat web bisa langsung dibuka; tempat biasa ditulis apa adanya. */
function Place({ text }: { text: string }) {
  const link = /^https?:\/\/|^www\.|^[\w-]+(\.[\w-]+)+\/\S/i.test(text.trim())
    ? normalizeLink(text)
    : null;
  return (
    <Fact icon={MapPin}>
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className={`wrap-anywhere underline underline-offset-4 ${ROW_LINK_CLASS}`}
        >
          {text}
        </a>
      ) : (
        text
      )}
    </Fact>
  );
}

function Fact({
  icon: Icon,
  to,
  state,
  note,
  children,
}: {
  icon: LucideIcon;
  to?: string;
  state?: BackState;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="relative flex min-h-14 items-center gap-4 py-3">
      <Icon
        aria-hidden="true"
        className="size-5 shrink-0 text-muted-foreground"
        strokeWidth={1.75}
      />
      <span className="min-w-0 flex-1 leading-snug wrap-break-word">
        {to ? (
          <Link to={to} state={state} className={ROW_LINK_CLASS}>
            {children}
          </Link>
        ) : (
          children
        )}
        {note ? <span className="mt-1 block text-sm text-muted-foreground">{note}</span> : null}
      </span>
      {to ? (
        <ChevronRight
          aria-hidden="true"
          className="size-[18px] shrink-0 text-muted-foreground"
          strokeWidth={1.75}
        />
      ) : null}
    </li>
  );
}
