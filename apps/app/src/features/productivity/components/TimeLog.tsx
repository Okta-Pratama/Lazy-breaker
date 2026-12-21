import {
  activeSeconds,
  addDays,
  groupTimeLog,
  pausedSecondsAt,
  productiveDay,
  type DayOptions,
  type LogDay,
  type RowOf,
} from '@lazy-breaker/core';
import { Button, EmptyState, cn } from '@lazy-breaker/ui';
import { History, Play, Square, TimerReset } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { formatClockDuration } from '../lib/duration';
import { formatSpent } from '../lib/spent';
import { weekdayLabel, dateLabel } from '../lib/stats-format';
import { localOf, useTimerStore } from '../lib/timer-store';
import { useNow } from '../lib/use-now';
import { useRunningSession } from '../lib/use-timer';
import { ActivityIcon } from './ActivityIcon';
import { useStringList } from '@/shared/use-string-list';

type Session = RowOf<'activity_sessions'>;
type ActivityType = RowOf<'activity_types'>;
type Card = RowOf<'cards'>;

const PAGE_DAYS = 7;

/**
 * Bar timer ala Clockify di atas catatan waktu: tulis yang sedang dikerjakan, pilih jenis,
 * ▶ Mulai. Saat sesi berjalan, bar menampilkan sesi itu dengan tombol selesai.
 */
export function QuickStartBar({ types, cards }: { types: ActivityType[]; cards: Card[] }) {
  const { t } = useTranslation();
  const running = useRunningSession();
  const requestStart = useTimerStore((s) => s.requestStart);
  const setFinishOpen = useTimerStore((s) => s.setFinishOpen);
  const local = useTimerStore((s) => s.local);
  const productive = types.filter((x) => x.is_productive);
  const [note, setNote] = useState('');
  const [typeId, setTypeId] = useState('');
  const chosen = typeId || productive[0]?.id || types[0]?.id || '';
  const now = useNow(1000);

  if (running) {
    const type = types.find((x) => x.id === running.activity_type_id);
    const card = cards.find((c) => c.id === running.card_id);
    const { pausedAt } = localOf(local, running.id);
    const paused = pausedSecondsAt(running.paused_seconds, pausedAt, now);
    const seconds = activeSeconds({ ...running, paused_seconds: paused }, now);
    return (
      <section
        aria-label={t('focus.log.runningLabel')}
        // Timer berjalan = kartu sorotan sand bermotif (About #155).
        className="motif-rings flex items-center gap-3 rounded-lg bg-sand-soft p-5 sm:gap-4 sm:p-6"
      >
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 animate-pulse rounded-full bg-sky shadow-[0_0_0_4px_var(--sky-soft)]"
        />
        <ActivityIcon icon={type?.icon ?? null} color={type?.color} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">
            {running.note ?? card?.title ?? type?.name}
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {/* Tanpa catatan/kartu, judulnya sudah nama jenis: jangan diulang di baris kedua. */}
            {running.note || card
              ? [type?.name, running.note ? card?.title : null].filter(Boolean).join(' · ')
              : null}
          </span>
        </span>
        <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
          {formatClockDuration(seconds)}
        </span>
        <Button onClick={() => setFinishOpen(true)}>
          <Square aria-hidden="true" strokeWidth={1.75} />
          <span className="hidden sm:inline">{t('focus.log.stop')}</span>
          <span className="sr-only sm:hidden">{t('focus.timer.stop')}</span>
        </Button>
      </section>
    );
  }

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (!chosen) return;
    requestStart({
      cardId: null,
      activityTypeId: chosen,
      spaceId: null,
      immediate: true,
      note: note.trim() || null,
    });
    setNote('');
  };

  return (
    <form
      onSubmit={submit}
      aria-label={t('focus.log.quickStart')}
      className="motif-dots flex flex-col gap-2 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <input
        aria-label={t('focus.log.whatLabel')}
        placeholder={t('focus.log.whatPlaceholder')}
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
        className="h-11 w-full min-w-0 shrink-0 rounded-md border sm:w-auto sm:flex-1 border-input bg-card px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15"
      />
      <div className="flex gap-2">
        <select
          aria-label={t('focus.timer.type')}
          value={chosen}
          onChange={(e) => setTypeId(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:w-44 sm:flex-none"
        >
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0"
          aria-label={t('focus.log.moreOptions')}
          title={t('focus.log.moreOptions')}
          onClick={() => {
            // Lembar mulai lengkap (pomodoro) dengan isian bar yang sudah diketik.
            requestStart({
              cardId: null,
              activityTypeId: chosen || null,
              spaceId: null,
              immediate: false,
              note: note.trim() || null,
            });
            setNote('');
          }}
        >
          <TimerReset aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button type="submit" className="h-11" disabled={!chosen}>
          <Play aria-hidden="true" strokeWidth={1.75} />
          {t('focus.timer.go')}
        </Button>
      </div>
    </form>
  );
}

/** Daftar sesi per hari dengan total harian; ▶ lanjutkan & klik untuk mengubah. */
export function TimeLogList({
  sessions,
  types,
  cards,
  options,
  onEdit,
}: {
  sessions: Session[];
  types: ActivityType[];
  cards: Card[];
  options: DayOptions;
  onEdit: (session: Session) => void;
}) {
  const { t } = useTranslation();
  const emptyHighlights = useStringList('focus.log.emptyHighlights');
  const [days, setDays] = useState(PAGE_DAYS);
  const now = useNow();
  const groups = useMemo(() => groupTimeLog(sessions, options, now), [sessions, options, now]);
  const shown = groups.slice(0, days);

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={History}
        title={t('focus.log.emptyTitle')}
        description={t('focus.log.emptyDescription')}
        highlights={emptyHighlights}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {shown.map((group) => (
        <DayGroup
          key={group.day}
          group={group}
          types={types}
          cards={cards}
          options={options}
          now={now}
          onEdit={onEdit}
        />
      ))}
      {groups.length > days ? (
        <Button
          variant="ghost"
          className="self-center"
          onClick={() => setDays((d) => d + PAGE_DAYS)}
        >
          {t('focus.log.more')}
        </Button>
      ) : null}
    </div>
  );
}

function DayGroup({
  group,
  types,
  cards,
  options,
  now,
  onEdit,
}: {
  group: LogDay<Session>;
  types: ActivityType[];
  cards: Card[];
  options: DayOptions;
  now: Date;
  onEdit: (session: Session) => void;
}) {
  const { t, i18n } = useTranslation();
  const today = productiveDay(now, options);
  const label =
    group.day === today
      ? t('focus.log.today')
      : group.day === addDays(today, -1)
        ? t('focus.log.yesterday')
        : dateLabel(group.day, i18n.language);
  const headingId = `log-${group.day}`;
  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h3 id={headingId} className="text-sm font-semibold">
          {label}
          {group.day === today || group.day === addDays(today, -1) ? (
            <span className="ml-2 font-normal text-muted-foreground">
              {weekdayLabel(group.day, i18n.language, 'long')}
            </span>
          ) : null}
        </h3>
        <span className="text-sm tabular-nums text-muted-foreground">
          {t('focus.log.dayTotal', { time: formatSpent(group.seconds, t) })}
        </span>
      </div>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {group.entries.map((s) => (
          <LogEntry
            key={s.id}
            session={s}
            type={types.find((x) => x.id === s.activity_type_id)}
            card={cards.find((c) => c.id === s.card_id)}
            timeZone={options.timeZone}
            onEdit={() => onEdit(s)}
          />
        ))}
      </ul>
    </section>
  );
}

function LogEntry({
  session,
  type,
  card,
  timeZone,
  onEdit,
}: {
  session: Session;
  type: ActivityType | undefined;
  card: Card | undefined;
  timeZone: string;
  onEdit: () => void;
}) {
  const { t, i18n } = useTranslation();
  const requestStart = useTimerStore((s) => s.requestStart);
  const clock = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(iso));
  const title = session.note ?? card?.title ?? type?.name ?? t('focus.log.untitled');
  const meta = [
    type?.name,
    session.note && card ? card.title : null,
    session.source === 'manual' || session.source === 'reader'
      ? t(`focus.log.source.${session.source}`)
      : null,
  ].filter(Boolean);
  return (
    <li className="flex items-center gap-1 pr-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={t('focus.log.edit', { title })}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <ActivityIcon icon={type?.icon ?? null} color={type?.color} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{meta.join(' · ')}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-sm font-medium tabular-nums">
            {formatSpent(session.active_seconds ?? 0, t)}
          </span>
          {session.ended_at ? (
            <span className="text-xs tabular-nums text-muted-foreground">
              {clock(session.started_at)}–{clock(session.ended_at)}
            </span>
          ) : null}
        </span>
      </button>
      <button
        type="button"
        aria-label={t('focus.log.resume', { title })}
        onClick={() =>
          requestStart({
            cardId: session.card_id,
            activityTypeId: session.activity_type_id,
            spaceId: session.space_id,
            immediate: true,
            note: session.note,
          })
        }
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
        )}
      >
        <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
    </li>
  );
}
