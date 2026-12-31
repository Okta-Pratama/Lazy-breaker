import { can, myOpenTasks, tasksForToday, type DueStatus, type RowOf } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useMySpaces } from '@/features/spaces';
import { useAllCards, useBoards, useDayOptions, useDoneColumns } from './hooks';
import { useNow } from './use-now';

export interface MyTask {
  card: RowOf<'cards'>;
  board: RowOf<'boards'>;
  /** Nama ruang timnya; `null` = Ruang Pribadi. */
  team: string | null;
  status: DueStatus | null;
  /** Boleh mengerjakannya; di ruang yang hanya boleh dilihat tidak ada tombol apa pun. */
  editable: boolean;
  /** Kolom "selesai" papannya; `null` = tidak ada, atau saya hanya boleh melihat ruang itu. */
  doneColumn: RowOf<'board_columns'> | null;
}

export interface MyTasksOptions {
  /** `today` = yang mendesak dan yang ditugaskan ke saya, `open` = semua yang belum selesai. */
  pick: 'today' | 'open';
  /** Hanya dari ruang ini; tanpa ini dari semua ruang. */
  spaceId?: string | undefined;
}

/**
 * Tugasku, paling mendesak dulu. `null` = masih memuat. Kartu di `keep` tetap ada di tempatnya walau
 * sudah selesai, supaya tandanya sempat terlihat sebelum barisnya hilang.
 */
export function useMyTasks(
  keep: ReadonlySet<string>,
  { pick, spaceId }: MyTasksOptions,
): MyTask[] | null {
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
    const spaceOf = new Map(spaces.map((s) => [s.space.id, s]));
    const open = cards
      .filter((card) => !spaceId || card.space_id === spaceId)
      // Tugas tim jadi tugasku hanya bila ditugaskan kepadaku. Yang kutulis di sana dan belum
      // diambil siapa pun menunggu di halaman timnya (About #244).
      .filter((card) => card.assignee_id === me || spaceOf.get(card.space_id)?.kind !== 'team')
      .map((card) => ({
        ...card,
        card,
        completed_at: keep.has(card.id) ? null : card.completed_at,
      }));
    const choose = pick === 'today' ? tasksForToday : myOpenTasks;
    return choose(open, me, now, options).flatMap(({ card: { card }, status }) => {
      const board = active.get(card.board_id);
      const space = spaceOf.get(card.space_id);
      if (!board) return [];
      const editable = Boolean(space && can(space.role, 'edit_content', space.kind));
      return [
        {
          card,
          board,
          team: space?.kind === 'team' ? space.space.name : null,
          status,
          editable,
          doneColumn: (editable && doneColumns.get(board.id)) || null,
        },
      ];
    });
  }, [me, cards, boards, doneColumns, spaces, options, now, keep, pick, spaceId]);
}
