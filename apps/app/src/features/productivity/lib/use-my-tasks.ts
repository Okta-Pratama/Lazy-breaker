import { can, tasksForToday, type DueStatus, type RowOf } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useMySpaces } from '@/features/spaces';
import { useAllCards, useBoards, useDayOptions, useDoneColumns } from './hooks';
import { useNow } from './use-now';

export interface MyTask {
  card: RowOf<'cards'>;
  board: RowOf<'boards'>;
  status: DueStatus | null;
  /** Kolom "selesai" papannya; `null` = tidak ada, atau saya hanya boleh melihat ruang itu. */
  doneColumn: RowOf<'board_columns'> | null;
}

/**
 * Tugasku untuk Hari Ini, paling mendesak dulu. `null` = masih memuat. Kartu di `keep` tetap ada di
 * tempatnya walau sudah selesai, supaya tandanya sempat terlihat sebelum barisnya hilang.
 */
export function useMyTasks(keep: ReadonlySet<string>): MyTask[] | null {
  const { session } = useData();
  const me = session?.userId;
  const cards = useAllCards();
  const boards = useBoards();
  const doneColumns = useDoneColumns();
  const spaces = useMySpaces();
  const options = useDayOptions();
  const now = useNow();
  return useMemo(() => {
    if (!me || !cards || !boards || !doneColumns || !spaces || !options) return null;
    const active = new Map(boards.filter((b) => !b.is_archived).map((b) => [b.id, b]));
    const editable = new Set(
      spaces.filter((s) => can(s.role, 'edit_content', s.kind)).map((s) => s.space.id),
    );
    const open = cards.map((card) => ({
      ...card,
      card,
      completed_at: keep.has(card.id) ? null : card.completed_at,
    }));
    return tasksForToday(open, me, now, options).flatMap(({ card: { card }, status }) => {
      const board = active.get(card.board_id);
      if (!board) return [];
      const doneColumn = editable.has(card.space_id) ? doneColumns.get(board.id) : undefined;
      return [{ card, board, status, doneColumn: doneColumn ?? null }];
    });
  }, [me, cards, boards, doneColumns, spaces, options, now, keep]);
}
