import { completionPatch, deterministicId, moveItem, type RowOf } from '@lazy-breaker/core';
import type { CreateInput, Repository, UpdatePatch } from '@lazy-breaker/db';

/** Repository board; dipisah dari hook supaya aksi bisa dites tanpa React. */
export interface BoardRepos {
  boards: Repository<'boards'>;
  columns: Repository<'board_columns'>;
  cards: Repository<'cards'>;
}

type Board = RowOf<'boards'>;
type Column = RowOf<'board_columns'>;
type Card = RowOf<'cards'>;

const lastPosition = (rows: readonly { position: number }[]) =>
  rows.reduce((max, r) => Math.max(max, r.position), 0);

export type ColumnTitles = readonly [string, string, string];

/** Board baru di ruang `spaceId`, lengkap dengan 3 kolom default (kolom terakhir = selesai). */
export async function createBoard(
  repos: BoardRepos,
  input: { title: string; spaceId: string; existing: readonly Board[] },
  columnTitles: ColumnTitles,
  /** Awalan id tetap, untuk papan yang bisa dibuat dua perangkat sekaligus. */
  key?: string,
): Promise<Board> {
  const fixed = (part: string) =>
    key ? { id: deterministicId(['boards', key, part]) } : undefined;
  const board = await repos.boards.create(
    {
      space_id: input.spaceId,
      title: input.title,
      description: null,
      color: null,
      position: lastPosition(input.existing) + 1,
      is_archived: false,
    },
    fixed('board'),
  );
  for (const [i, title] of columnTitles.entries()) {
    await repos.columns.create(
      {
        space_id: board.space_id,
        board_id: board.id,
        title,
        position: i + 1,
        wip_limit: null,
        is_done_column: i === columnTitles.length - 1,
      },
      fixed(`column-${String(i)}`),
    );
  }
  return board;
}

/** Satu-satunya papan sebuah tim (About #246). Tidak berbuat apa-apa bila papannya sudah ada. */
export async function ensureTeamBoard(
  repos: BoardRepos,
  spaceId: string,
  title: string,
  columnTitles: ColumnTitles,
): Promise<void> {
  const existing = await repos.boards.list((b) => b.space_id === spaceId);
  if (existing.length > 0) return;
  await createBoard(repos, { title, spaceId, existing }, columnTitles, `team:${spaceId}`);
}

/** Soft delete tidak memicu cascade FK, jadi kolom & kartu ikut dihapus di sini. */
export async function deleteBoard(
  repos: BoardRepos,
  board: Board,
  columns: readonly Column[],
  cards: readonly Card[],
): Promise<void> {
  for (const card of cards) await repos.cards.softDelete(card.id);
  for (const column of columns) await repos.columns.softDelete(column.id);
  await repos.boards.softDelete(board.id);
}

export async function createColumn(
  repos: BoardRepos,
  board: Board,
  title: string,
  columns: readonly Column[],
): Promise<Column> {
  return repos.columns.create({
    space_id: board.space_id,
    board_id: board.id,
    title,
    position: lastPosition(columns) + 1,
    wip_limit: null,
    is_done_column: false,
  });
}

export async function moveColumn(
  repos: BoardRepos,
  columns: readonly Column[],
  id: string,
  toIndex: number,
): Promise<void> {
  for (const u of moveItem(columns, id, toIndex)) {
    await repos.columns.update(u.id, { position: u.position });
  }
}

/**
 * Ubah kolom. Hanya satu kolom selesai per board: menandai kolom ini mencabut tanda kolom lain,
 * dan `completed_at` kartu di kolom-kolom itu ikut disesuaikan.
 */
export async function updateColumn(
  repos: BoardRepos,
  column: Column,
  patch: Pick<UpdatePatch<'board_columns'>, 'title' | 'wip_limit' | 'is_done_column'>,
  columns: readonly Column[],
  cards: readonly Card[],
  now: Date,
): Promise<void> {
  await repos.columns.update(column.id, patch);
  if (patch.is_done_column === undefined || patch.is_done_column === column.is_done_column) return;
  const affected = new Map<string, boolean>([[column.id, patch.is_done_column]]);
  if (patch.is_done_column) {
    for (const other of columns) {
      if (other.id !== column.id && other.is_done_column) {
        await repos.columns.update(other.id, { is_done_column: false });
        affected.set(other.id, false);
      }
    }
  }
  for (const card of cards) {
    const isDone = affected.get(card.column_id);
    if (isDone === undefined) continue;
    const change = completionPatch(card, isDone, now);
    if ('completed_at' in change) await repos.cards.update(card.id, change);
  }
}

export async function deleteColumn(
  repos: BoardRepos,
  column: Column,
  cards: readonly Card[],
): Promise<void> {
  for (const card of cards) {
    if (card.column_id === column.id) await repos.cards.softDelete(card.id);
  }
  await repos.columns.softDelete(column.id);
}

export async function createCard(
  repos: BoardRepos,
  column: Column,
  title: string,
  cards: readonly Card[],
  now: Date,
  extra: Partial<Pick<CreateInput<'cards'>, 'due_at' | 'assignee_id' | 'position'>> = {},
): Promise<Card> {
  const input: CreateInput<'cards'> = {
    space_id: column.space_id,
    board_id: column.board_id,
    column_id: column.id,
    title,
    description: null,
    activity_type_id: null,
    priority: 2,
    labels: [],
    checklist: [],
    due_at: null,
    estimate_minutes: null,
    position: lastPosition(cards.filter((c) => c.column_id === column.id)) + 1,
    completed_at: column.is_done_column ? now.toISOString() : null,
    linked_whiteboard_id: null,
    linked_whiteboard_frame_id: null,
    linked_book_id: null,
    assignee_id: null,
    ...extra,
  };
  return repos.cards.create(input);
}

/** Pindahkan kartu ke `toColumn` pada indeks `toIndex` (urutan akhir di kolom tujuan). */
export async function moveCard(
  repos: BoardRepos,
  card: Card,
  toColumn: Column,
  toIndex: number,
  cards: readonly Card[],
  now: Date,
): Promise<void> {
  const target = cards.filter((c) => c.column_id === toColumn.id);
  const updates = moveItem(target, card.id, toIndex);
  const sameColumn = card.column_id === toColumn.id;
  if (sameColumn && updates.length === 0) return;
  for (const u of updates) {
    if (u.id === card.id) continue;
    await repos.cards.update(u.id, { position: u.position });
  }
  const own = updates.find((u) => u.id === card.id);
  await repos.cards.update(card.id, {
    column_id: toColumn.id,
    ...(own ? { position: own.position } : {}),
    ...completionPatch(card, toColumn.is_done_column, now),
  });
}
