import { formatMinutes } from '@/shared/format-minutes';
import {
  dueStatus,
  parseChecklist,
  spaceInitials,
  type DayOptions,
  type RowOf,
} from '@lazy-breaker/core';
import { Badge, cn } from '@lazy-breaker/ui';
import { CalendarClock, CheckSquare, Clock, Flag, Play, Timer } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FrameCover } from '@/features/workspace';
import { useCardPeople } from '../lib/card-people';
import { formatDue } from '../lib/format';
import { formatSpent } from '../lib/spent';

const dueTone = {
  overdue: 'text-destructive',
  today: 'text-primary',
  week: 'text-muted-foreground',
  later: 'text-muted-foreground',
} as const;

/** Isi kartu (dipakai di kolom dan di overlay saat digeser). */
export function CardTile({
  card,
  now,
  options,
  handle,
  onOpen,
  onStart,
  dragging = false,
  spentSeconds = 0,
  running = false,
}: {
  card: RowOf<'cards'>;
  now: Date;
  options: DayOptions;
  handle?: ReactNode;
  onOpen?: () => void;
  /** ▶ Mulai sesi dari kartu (05 §2); tidak tampil untuk kartu selesai. */
  onStart?: () => void;
  dragging?: boolean;
  /** Total waktu kerja kartu dari catatan waktu (About #86). */
  spentSeconds?: number;
  /** Timer sedang berjalan untuk kartu ini. */
  running?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const checklist = parseChecklist(card.checklist);
  const done = checklist.filter((i) => i.done).length;
  const status = card.completed_at ? null : dueStatus(card.due_at, now, options);
  const people = useCardPeople();
  const assignee = people && card.assignee_id ? people(card.assignee_id) : null;
  return (
    <div
      className={cn(
        'group overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm',
        dragging && 'shadow-lg ring-2 ring-ring',
        running && 'border-primary',
        card.completed_at && 'opacity-75',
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
      <div className="flex items-start gap-1 p-2">
        <button
          type="button"
          onClick={onOpen}
          aria-label={t('focus.card.open', { title: card.title })}
          className="flex min-h-11 min-w-0 flex-1 flex-col items-start gap-1.5 rounded-md p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {card.labels.length > 0 ? (
            <span className="flex flex-wrap gap-1">
              {card.labels.map((label) => (
                <Badge key={label} variant="secondary" className="text-xs">
                  {label}
                </Badge>
              ))}
            </span>
          ) : null}
          <span
            className={cn('text-sm font-medium break-words', card.completed_at && 'line-through')}
          >
            {card.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {card.priority === 3 ? (
              <span className="flex items-center gap-1 text-destructive">
                <Flag aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {t('focus.card.priorities.3')}
              </span>
            ) : null}
            {status && card.due_at ? (
              <span className={cn('flex items-center gap-1', dueTone[status])}>
                <CalendarClock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {t(`focus.due.${status}`, {
                  date: formatDue(card.due_at, options.timeZone, i18n.language),
                })}
              </span>
            ) : null}
            {checklist.length > 0 ? (
              <span
                className="flex items-center gap-1"
                aria-label={t('focus.card.checklistProgress', { done, total: checklist.length })}
              >
                <CheckSquare aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {done}/{checklist.length}
              </span>
            ) : null}
            {card.estimate_minutes ? (
              <span className="flex items-center gap-1">
                <Timer aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {formatMinutes(card.estimate_minutes, t)}
              </span>
            ) : null}
            {assignee ? (
              <span
                className="flex items-center gap-1"
                aria-label={`${t('spaces.assignee.label')} ${assignee}`}
              >
                <span
                  aria-hidden="true"
                  className="grid size-5 place-items-center rounded-sm bg-primary text-xs font-medium text-primary-foreground"
                >
                  {spaceInitials(assignee)}
                </span>
              </span>
            ) : null}
            {running ? (
              <span className="flex items-center gap-1 font-medium text-foreground">
                <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-primary" />
                {t('focus.log.runningCard')}
              </span>
            ) : null}
            {spentSeconds >= 60 ? (
              <span
                className="flex items-center gap-1 tabular-nums"
                aria-label={t('focus.log.cardTime', { time: formatSpent(spentSeconds, t) })}
              >
                <Clock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                {formatSpent(spentSeconds, t)}
              </span>
            ) : null}
          </span>
        </button>
        <div className="flex flex-col items-center">
          {handle}
          {onStart && !card.completed_at && !running ? (
            <button
              type="button"
              onClick={onStart}
              aria-label={t('focus.timer.startCard', { title: card.title })}
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-primary outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
