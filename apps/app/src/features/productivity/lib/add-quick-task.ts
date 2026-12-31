import type { RowOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import {
  createBoard,
  createCard,
  createColumn,
  type BoardRepos,
  type ColumnTitles,
} from './board-actions';

export interface NewTask {
  title: string;
  dueAt: string | null;
}

export const defaultColumns = (t: TFunction): ColumnTitles => [
  t('focus.defaultColumns.todo'),
  t('focus.defaultColumns.doing'),
  t('focus.defaultColumns.done'),
];

/**
 * Tugas dari satu baris tulisan. Tugas pertama menyiapkan papannya sendiri: papan kosong bukan
 * langkah yang perlu dilewati.
 */
export async function addQuickTask(
  repos: BoardRepos,
  { title, dueAt }: NewTask,
  place: {
    board: RowOf<'boards'> | undefined;
    spaceId: string;
    existing: RowOf<'boards'>[];
    /** Kolom yang dipilih; tanpa ini, atau bila sudah tidak ada, kolom pertama. */
    columnId?: string | null;
  },
  t: TFunction,
): Promise<void> {
  const { board, spaceId, existing } = place;
  const target =
    board ??
    (await createBoard(
      repos,
      { title: t('focus.defaultBoard'), spaceId, existing },
      defaultColumns(t),
    ));
  const its = (await repos.columns.list((c) => c.board_id === target.id)).sort(
    (a, b) => a.position - b.position,
  );
  const column =
    its.find((c) => c.id === place.columnId) ??
    its.find((c) => !c.is_done_column) ??
    (await createColumn(repos, target, t('focus.defaultColumns.todo'), its));
  const inColumn = await repos.cards.list((c) => c.column_id === column.id);
  // Paling atas: di kolom yang panjang, tugas yang jatuh ke bawah terlihat seperti tidak tersimpan.
  const position = Math.min(1, ...inColumn.map((c) => c.position)) - 1;
  await createCard(repos, column, title, inColumn, new Date(), { due_at: dueAt, position });
}
