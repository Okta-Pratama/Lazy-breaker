import { WHOLE_BOARD, type RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useData } from '@/app/data/data-context';

export interface LinkedFrame {
  row: RowOf<'whiteboard_frames'>;
  board: Pick<RowOf<'whiteboards'>, 'id' | 'title'>;
}

/** Bingkai milik kartu beserta papannya. `null` = papan atau barisnya tidak ada lagi. */
export function useLinkedFrame(frameId: string | null): LinkedFrame | null | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!frameId) return null;
    const row = await db.rows('whiteboard_frames').get(frameId);
    if (!row || row.deleted_at !== null) return null;
    const board = await db.rows('whiteboards').get(row.whiteboard_id);
    return board && board.deleted_at === null
      ? { row, board: { id: board.id, title: board.title } }
      : null;
  }, [db, frameId]);
}

/** Alamat papan yang langsung menyorot bingkainya. */
export const frameLink = (boardId: string, elementId?: string) =>
  `/workspace/${boardId}${elementId && elementId !== WHOLE_BOARD ? `?frame=${encodeURIComponent(elementId)}` : ''}`;
