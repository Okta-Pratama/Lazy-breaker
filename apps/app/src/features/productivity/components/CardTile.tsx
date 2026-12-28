import { formatMinutes } from '@/shared/format-minutes';
import {
  callName,
  dueStatus,
  parseChecklist,
  spaceInitials,
  type DayOptions,
  type RowOf,
} from '@lazy-breaker/core';
import { Badge, Button, cn } from '@lazy-breaker/ui';
import { CalendarClock, CheckSquare, Clock, Flag, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FrameCover } from '@/features/workspace';
import { DoneToggle } from '@/shared/DoneToggle';
import { useCardPeople } from '../lib/card-people';
import { dueLabel } from '../lib/due-label';
import { formatSpent } from '../lib/spent';
import { RunningClock } from './RunningClock';

const dueTone = {
  overdue: 'font-medium text-destructive',
  today: 'font-medium text-foreground',
  week: '',
  later: '',
} as const;

/** Satu keterangan kecil di kartu: ikon dan angkanya. */
function Fact({
  icon: Icon,
  label,
  className,
  children,
}: {
  icon: typeof Clock;
  /** Untuk pembaca layar, bila angkanya saja tidak menjelaskan. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span aria-label={label} className={cn('flex items-center gap-1', className)}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      {children}
    </span>
  );
}

/** Isi kartu (dipakai di kolom dan di overlay saat digeser). */
export function CardTile({
  card,
  now,
  options,
  handle,
  onOpen,
  onToggle,
  onStart,
  dragging = false,
  spentSeconds = 0,
  running = false,
}: {
  card: RowOf<'cards'>;
  now: Date;
  options: DayOptions;
  /** Pegangan untuk keyboard; hanya terlihat saat difokus. */
  handle?: ReactNode;
  onOpen?: () => void;
  /** Lingkaran selesai; tidak ada bila papannya tidak punya kolom selesai. */
  onToggle?: (() => void) | undefined;
  /** ▶ Mulai sesi dari kartu (05 §2); tidak tampil untuk kartu selesai. */
  onStart?: (() => void) | undefined;
  dragging?: boolean;
  /** Total waktu kerja kartu dari catatan waktu (About #86). */
  spentSeconds?: number;
  /** Timer sedang berjalan untuk kartu ini. */
  running?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const checklist = parseChecklist(card.checklist);
  const checked = checklist.filter((i) => i.done).length;
  const done = card.completed_at !== null;
  const status = done ? null : dueStatus(card.due_at, now, options);
  const people = useCardPeople();
  const assignee = people && card.assignee_id ? people.nameOf(card.assignee_id) : null;
  const mine = people !== null && card.assignee_id === people.me;
  const spent = spentSeconds >= 60 ? formatSpent(spentSeconds, t) : null;
  const estimate = card.estimate_minutes ? formatMinutes(card.estimate_minutes, t) : null;
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border bg-card text-card-foreground shadow-xs',
        dragging && 'shadow-lg ring-2 ring-ring',
        // Di papan tim, milikku bertepi tegas supaya langsung terlihat di antara milik orang lain.
        (running || mine) && 'border-primary',
      )}
    >
      {card.linked_whiteboard_frame_id ? (
        // Tombol utama di bawahnya sudah membuka kartu; sampul hanya memperluas daerah ketuknya.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={onOpen}
          className="block w-full cursor-pointer border-b"
        >
          <FrameCover frameId={card.linked_whiteboard_frame_id} size="card" />
        </button>
      ) : null}
      <div className="flex items-start gap-3 px-3">
        {onToggle ? (
          <DoneToggle
            done={done}
            label={t('focus.tasks.complete', { title: card.title })}
            onToggle={onToggle}
            className="-mb-3 -ml-[0.6875rem] mt-px -mr-[0.6875rem]"
          />
        ) : null}
        <button
          type="button"
          onClick={onOpen}
          aria-label={t('focus.card.open', { title: card.title })}
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start gap-2 rounded-md py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn(
              'max-w-full text-sm leading-snug font-medium break-words',
              done && 'text-muted-foreground line-through',
            )}
          >
            {card.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums empty:hidden">
            {status && card.due_at ? (
              <Fact icon={CalendarClock} className={dueTone[status]}>
                {dueLabel(card.due_at, now, options, i18n.language, t)}
              </Fact>
            ) : null}
            {card.priority === 3 && !done ? (
              <Fact icon={Flag} className="font-medium text-foreground">
                {t('focus.card.priorities.3')}
              </Fact>
            ) : null}
            {checklist.length > 0 ? (
              <Fact
                icon={CheckSquare}
                label={t('focus.card.checklistLabel', { done: checked, total: checklist.length })}
              >
                {checked}/{checklist.length}
              </Fact>
            ) : null}
            {running ? <RunningClock /> : null}
            {spent && !running ? (
              <Fact icon={Clock} label={t('focus.log.cardTime', { time: spent })}>
                {estimate ? t('focus.card.spentOf', { spent, estimate }) : spent}
              </Fact>
            ) : estimate && !done ? (
              <Fact icon={Clock}>{t('focus.card.estimated', { time: estimate })}</Fact>
            ) : null}
            {assignee ? (
              <span
                className="flex min-w-0 items-center gap-1.5"
                aria-label={`${t('spaces.assignee.label')} ${assignee}`}
              >
                {mine ? null : (
                  <span
                    aria-hidden="true"
                    className="grid h-5 min-w-5 place-items-center rounded-sm bg-secondary px-1 text-xs font-medium text-foreground"
                  >
                    {spaceInitials(assignee)}
                  </span>
                )}
                <span aria-hidden="true" className="min-w-0 truncate">
                  {callName(assignee)}
                </span>
              </span>
            ) : people && !done ? (
              <span>{t('focus.who.free')}</span>
            ) : null}
          </span>
          {card.labels.length > 0 ? (
            <span className="flex max-w-full flex-wrap gap-1">
              {card.labels.map((label) => (
                <Badge key={label} variant="secondary" className="max-w-full text-xs">
                  <span className="truncate">{label}</span>
                </Badge>
              ))}
            </span>
          ) : null}
        </button>
        {onStart && !done && !running ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('focus.timer.startCard', { title: card.title })}
            onClick={onStart}
            className="-mr-2 text-muted-foreground hover:text-foreground"
          >
            <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Button>
        ) : null}
      </div>
      {handle}
    </div>
  );
}
