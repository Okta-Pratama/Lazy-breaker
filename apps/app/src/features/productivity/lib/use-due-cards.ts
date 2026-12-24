import { dueStatus, type DueStatus, type RowOf } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useAllCards, useBoards, useDayOptions } from './hooks';
import { useNow } from './use-now';

/** Yang terlambat dan hari ini selalu tampil; yang pekan ini mengisi sisanya sampai sebanyak ini. */
const SHORT_LIST = 5;

export interface DueCard {
  card: RowOf<'cards'>;
  board: RowOf<'boards'> | undefined;
  status: DueStatus;
}

/** Kartu bertenggat yang tampil di Hari Ini, paling mendesak dulu. `null` = masih memuat. */
export function useDueCards(): DueCard[] | null {
  const cards = useAllCards();
  const boards = useBoards();
  const options = useDayOptions();
  const now = useNow();
  return useMemo(() => {
    if (!cards || !boards || !options) return null;
    const active = new Map(boards.filter((b) => !b.is_archived).map((b) => [b.id, b]));
    const open = cards
      .filter((c) => c.completed_at === null && active.has(c.board_id))
      .flatMap((card) => {
        const status = dueStatus(card.due_at, now, options);
        return status ? [{ card, board: active.get(card.board_id), status }] : [];
      })
      .sort((a, b) => (a.card.due_at ?? '').localeCompare(b.card.due_at ?? ''));
    const urgent = open.filter((x) => x.status === 'overdue' || x.status === 'today');
    const week = open.filter((x) => x.status === 'week');
    return [...urgent, ...week.slice(0, Math.max(0, SHORT_LIST - urgent.length))];
  }, [cards, boards, options, now]);
}
