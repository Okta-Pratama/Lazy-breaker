import { dueStatus, parseChecklist, type DayOptions, type RowOf } from '@lazy-breaker/core';
import { Badge, cn } from '@lazy-breaker/ui';
import { CalendarClock, CheckSquare, Flag, Play, Timer } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDue } from '../lib/format';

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
}: {
  card: RowOf<'cards'>;
  now: Date;
  options: DayOptions;
  handle?: ReactNode;
  onOpen?: () => void;
  /** ▶ Mulai sesi dari kartu (05 §2); tidak tampil untuk kartu selesai. */
  onStart?: () => void;
  dragging?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const checklist = parseChecklist(card.checklist);
  const done = checklist.filter((i) => i.done).length;
  const status = card.completed_at ? null : dueStatus(card.due_at, now, options);
  return (
    <div
      className={cn(
        'group flex items-start gap-1 rounded-lg border bg-card p-2 text-card-foreground shadow-sm',
        dragging && 'shadow-lg ring-2 ring-ring',
        card.completed_at && 'opacity-75',
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={t('focus.card.open', { title: card.title })}
        className="flex min-h-11 min-w-0 flex-1 flex-col items-start gap-1.5 rounded-md p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {card.labels.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {card.labels.map((label) => (
              <Badge key={label} variant="secondary" className="text-[11px]">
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
              {t('focus.card.estimateShort', { count: card.estimate_minutes })}
            </span>
          ) : null}
        </span>
      </button>
      <div className="flex flex-col items-center">
        {handle}
        {onStart && !card.completed_at ? (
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
  );
}
