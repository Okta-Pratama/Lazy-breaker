import type { RowOf } from '@lazy-breaker/core';
import { useLiveRows, type WhiteboardSaver } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { whiteboardSaver } from './saver';

export type WhiteboardRow = RowOf<'whiteboards'>;

/** Semua whiteboard yang belum dihapus. `undefined` = memuat. */
export function useWhiteboards(): WhiteboardRow[] | undefined {
  const { db } = useData();
  return useLiveRows(
    async () => (await db.rows('whiteboards').toArray()).filter((w) => w.deleted_at === null),
    [db],
  );
}

/** Id papan yang punya draf belum tersimpan di server. */
export function useDraftIds(): Set<string> | undefined {
  const { db } = useData();
  return useLiveRows(
    async () => new Set((await db.whiteboard_drafts.toArray()).map((d) => d.id)),
    [db],
  );
}

/** `null` = tidak ada / terhapus, `undefined` = memuat. */
export function useWhiteboard(id: string | undefined): WhiteboardRow | null | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!id) return null;
    const row = await db.rows('whiteboards').get(id);
    return row && row.deleted_at === null ? row : null;
  }, [db, id]);
}

export function useConflictLabel(): (nowMs: number) => string {
  const { t, i18n } = useTranslation();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(i18n.language, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    return (nowMs: number) =>
      t('workspace.conflictLabel', { time: format.format(new Date(nowMs)) });
  }, [t, i18n.language]);
}

export function useWhiteboardSaver(): WhiteboardSaver | null {
  const { db, whiteboards, session } = useData();
  const { t } = useTranslation();
  const conflictLabel = useConflictLabel();
  const userId = session?.userId;
  return useMemo(
    () =>
      userId
        ? whiteboardSaver({
            db,
            remote: whiteboards,
            userId,
            conflictLabel,
            untitled: t('workspace.untitled'),
          })
        : null,
    [db, whiteboards, userId, conflictLabel, t],
  );
}
