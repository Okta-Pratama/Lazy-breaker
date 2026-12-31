import { type DayOptions, type RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import type { BoardRepos } from './board-actions';

const alive = <T extends { deleted_at: string | null }>(rows: T[]) =>
  rows.filter((r) => r.deleted_at === null);
const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

/**
 * Board yang masih hidup (termasuk yang diarsipkan), urut posisi. Dengan `spaceId` hanya board
 * ruang itu (pemilih ruang); tanpa itu semua ruang.
 */
export function useBoards(spaceId?: string): RowOf<'boards'>[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const rows = spaceId
      ? await db.rows('boards').where('space_id').equals(spaceId).toArray()
      : await db.rows('boards').toArray();
    return alive(rows).sort(byPosition);
  }, [db, spaceId]);
}

export interface BoardData {
  board: RowOf<'boards'>;
  columns: RowOf<'board_columns'>[];
  cards: RowOf<'cards'>[];
}

/** Board + kolom + kartu. `null` = tidak ada (atau terhapus), `undefined` = memuat. */
export function useBoardData(boardId: string | undefined): BoardData | null | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!boardId) return null;
    const board = await db.rows('boards').get(boardId);
    if (!board || board.deleted_at !== null) return null;
    const [columns, cards] = await Promise.all([
      db.rows('board_columns').where('space_id').equals(board.space_id).toArray(),
      db.rows('cards').where('space_id').equals(board.space_id).toArray(),
    ]);
    return {
      board,
      columns: alive(columns.filter((c) => c.board_id === boardId)).sort(byPosition),
      cards: alive(cards.filter((c) => c.board_id === boardId)).sort(byPosition),
    };
  }, [db, boardId]);
}

/** Semua kartu hidup (untuk kartu bertenggat di Hari Ini dan hitungan di daftar board). */
export function useAllCards(): RowOf<'cards'>[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => alive(await db.rows('cards').toArray()), [db]);
}

/** Semua kolom hidup dari semua papan. */
export function useAllColumns(): RowOf<'board_columns'>[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => alive(await db.rows('board_columns').toArray()), [db]);
}

/** Kolom "selesai" tiap papan (paling banyak satu), menurut id papannya. */
export function useDoneColumns(): Map<string, RowOf<'board_columns'>> | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const columns = alive(await db.rows('board_columns').toArray());
    return new Map(columns.filter((c) => c.is_done_column).map((c) => [c.board_id, c]));
  }, [db]);
}

export function useActivityTypes(): RowOf<'activity_types'>[] | undefined {
  const { db } = useData();
  return useLiveRows(
    async () => alive(await db.rows('activity_types').toArray()).sort(byPosition),
    [db],
  );
}

/**
 * Semua jenis, termasuk yang sudah dihapus: waktu yang sudah tercatat tetap dihitung dan tetap
 * bernama. Untuk pilihan di formulir pakai `useActivityTypes` atau `typeChoices`.
 */
export function useAllTypes(): RowOf<'activity_types'>[] | undefined {
  const { db } = useData();
  return useLiveRows(
    async () => (await db.rows('activity_types').toArray()).sort(byPosition),
    [db],
  );
}

/** Jenis yang bisa dipilih, ditambah `current` walau sudah dihapus: yang tersimpan tidak bergeser. */
export function typeChoices(
  types: readonly RowOf<'activity_types'>[],
  current: string,
): RowOf<'activity_types'>[] {
  return types.filter((type) => type.deleted_at === null || type.id === current);
}

export function useBooks(): Pick<RowOf<'books'>, 'id' | 'title'>[] | undefined {
  const { db } = useData();
  return useLiveRows(
    async () =>
      alive(await db.rows('books').toArray())
        .map(({ id, title }) => ({ id, title }))
        .sort((a, b) => a.title.localeCompare(b.title)),
    [db],
  );
}

/** Whiteboard satu ruang (pilihan tautan di detail kartu, 06 §8), urut judul. */
export function useSpaceWhiteboards(
  spaceId: string | undefined,
): Pick<RowOf<'whiteboards'>, 'id' | 'title'>[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!spaceId) return [];
    const rows = await db.rows('whiteboards').where('space_id').equals(spaceId).toArray();
    return alive(rows)
      .map(({ id, title }) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [db, spaceId]);
}

/** Target per jenis yang masih hidup. */
export function useGoals(): RowOf<'goals'>[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => alive(await db.rows('goals').toArray()), [db]);
}

/** Zona waktu + batas hari pengguna (default WIB, 04:00). */
export function useDayOptions(): DayOptions | undefined {
  const profile = useProfile();
  return useMemo(
    () =>
      profile === undefined
        ? undefined
        : {
            timeZone: profile?.timezone ?? 'Asia/Jakarta',
            dayStart: profile?.day_start_time ?? '04:00',
          },
    [profile],
  );
}

export function useBoardRepos(): BoardRepos | null {
  const boards = useRepository('boards');
  const columns = useRepository('board_columns');
  const cards = useRepository('cards');
  return useMemo(
    () => (boards && columns && cards ? { boards, columns, cards } : null),
    [boards, columns, cards],
  );
}
