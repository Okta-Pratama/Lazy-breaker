import { dueStatus } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { CalendarClock } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDue } from '../lib/format';
import { useAllCards, useBoards, useDayOptions } from '../lib/hooks';
import { useNow } from '../lib/use-now';

/** Kartu bertenggat hari ini atau terlambat, untuk layar Hari Ini (05 §2). Kosong = tidak tampil. */
export function DueCards() {
  const { t, i18n } = useTranslation();
  const cards = useAllCards();
  const boards = useBoards();
  const options = useDayOptions();
  const now = useNow();

  const due = useMemo(() => {
    if (!cards || !boards || !options) return [];
    const active = new Map(boards.filter((b) => !b.is_archived).map((b) => [b.id, b]));
    return cards
      .filter((c) => c.completed_at === null && active.has(c.board_id))
      .map((card) => ({
        card,
        board: active.get(card.board_id),
        status: dueStatus(card.due_at, now, options),
      }))
      .filter((x) => x.status === 'overdue' || x.status === 'today')
      .sort((a, b) => (a.card.due_at ?? '').localeCompare(b.card.due_at ?? ''));
  }, [cards, boards, options, now]);

  if (due.length === 0 || !options) return null;

  return (
    <section aria-labelledby="due-cards-title" className="mt-6">
      <h2 id="due-cards-title" className="text-[17px] font-semibold tracking-tight">
        {t('focus.dueToday.title')}
      </h2>
      <ul className="mt-2 flex flex-col gap-2">
        {due.map(({ card, board, status }) => (
          <li key={card.id}>
            <Link
              to={`/focus/boards/${card.board_id}?card=${card.id}`}
              aria-label={`${card.title} · ${t('focus.dueToday.openBoard', { board: board?.title ?? '' })}`}
              className="flex min-h-11 items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CalendarClock
                aria-hidden="true"
                className={cn(
                  'size-4 shrink-0',
                  status === 'overdue' ? 'text-destructive' : 'text-primary',
                )}
                strokeWidth={1.75}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{card.title}</span>
                <span
                  className={cn(
                    'text-xs',
                    status === 'overdue' ? 'text-destructive' : 'text-muted-foreground',
                  )}
                >
                  {t(`focus.due.${status ?? 'later'}`, {
                    date: formatDue(card.due_at ?? '', options.timeZone, i18n.language),
                  })}{' '}
                  · {board?.title}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
