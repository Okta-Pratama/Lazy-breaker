import { dayTasks, type DayTasks, type RowOf } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useMySpaces } from '@/features/spaces';
import { useAllCards, useAllColumns, useBoards, useDayOptions } from './hooks';
import { useNow } from './use-now';
import { useRunningSession } from './use-timer';

/**
 * Tugas hari ini di puncak Produktif: milikku dari semua ruang, atau milik seluruh tim bila `spaceId`
 * diisi. `undefined` = masih memuat.
 */
export function useDayTasks(spaceId?: string): DayTasks<RowOf<'cards'>> | undefined {
  const me = useData().session?.userId;
  const cards = useAllCards();
  const columns = useAllColumns();
  const boards = useBoards(spaceId);
  const spaces = useMySpaces();
  const options = useDayOptions();
  const running = useRunningSession();
  const now = useNow();
  return useMemo(() => {
    if (!cards || !columns || !boards || !spaces || !options || running === undefined) return;
    const shown = new Set(boards.filter((b) => !b.is_archived).map((b) => b.id));
    const teams = new Set(spaces.filter((s) => s.kind === 'team').map((s) => s.space.id));
    const wanted = cards.filter(
      (c) =>
        shown.has(c.board_id) &&
        // Kartu tim yang belum diambil siapa pun menunggu di halaman timnya (About #244).
        (spaceId ? c.space_id === spaceId : c.assignee_id === me || !teams.has(c.space_id)),
    );
    return dayTasks(wanted, columns, running?.card_id ?? null, now, options);
  }, [cards, columns, boards, spaces, options, running, now, me, spaceId]);
}
