import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb } from '@lazy-breaker/db';
import { useData } from '@/app/data/data-context';
import type { PageRow } from './book-session';

export type NotebookRow = RowOf<'notebooks'>;

const byPosition = (a: PageRow, b: PageRow) => a.position - b.position || (a.id < b.id ? -1 : 1);

export async function readPages(db: LazyBreakerDb, notebookId: string): Promise<PageRow[]> {
  const rows = await db.rows('notebook_pages').where('notebook_id').equals(notebookId).toArray();
  return rows.filter((p) => p.deleted_at === null).sort(byPosition);
}

/** `null` = tidak ada atau terhapus. */
export function useNotebook(id: string | undefined): NotebookRow | null | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const row = id ? await db.rows('notebooks').get(id) : undefined;
    return row && row.deleted_at === null ? row : null;
  }, [db, id]);
}

export function usePages(notebookId: string): PageRow[] | undefined {
  const { db } = useData();
  return useLiveRows(() => readPages(db, notebookId), [db, notebookId]);
}

export interface NotebookItem {
  row: NotebookRow;
  pageCount: number;
  /** Terakhir ditulis, di halaman mana pun. */
  editedAt: string;
}

/** Buku menurut saringan, yang terakhir ditulis lebih dulu. */
export function useNotebooks(
  filter: { spaceId: string | undefined } | { writtenBy: string | undefined },
): NotebookItem[] | undefined {
  const { db } = useData();
  const [index, value] =
    'spaceId' in filter ? ['space_id', filter.spaceId] : ['user_id', filter.writtenBy];
  return useLiveRows(async () => {
    if (!value) return undefined;
    const books = await db.rows('notebooks').where(index).equals(value).toArray();
    const pages = await db
      .rows('notebook_pages')
      .where('notebook_id')
      .anyOf(books.map((b) => b.id))
      .toArray();
    const live = new Map(
      books
        .filter((b) => b.deleted_at === null)
        .map((row) => [row.id, { row, pageCount: 0, editedAt: row.updated_at }]),
    );
    for (const page of pages) {
      const item = live.get(page.notebook_id);
      if (!item || page.deleted_at !== null) continue;
      item.pageCount += 1;
      if (page.updated_at > item.editedAt) item.editedAt = page.updated_at;
    }
    return [...live.values()].sort((a, b) => b.editedAt.localeCompare(a.editedAt));
  }, [db, index, value]);
}

/** Buku yang ditautkan ke jadwal atau rapat ini. */
export function useOccurrenceNotebook(occurrence: Occurrence | null): NotebookRow | undefined {
  const { db, session } = useData();
  const eventId = occurrence?.eventId;
  const meetingId = occurrence?.meeting?.id;
  const userId = session?.userId;
  return (
    useLiveRows(async () => {
      if (!eventId && !meetingId) return null;
      const rows = await db.rows('notebooks').toArray();
      return (
        rows
          .filter(
            (n) =>
              n.deleted_at === null &&
              (meetingId
                ? n.linked_meeting_id === meetingId
                : n.linked_event_id === eventId && n.user_id === userId),
          )
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ?? null
      );
    }, [db, eventId, meetingId, userId]) ?? undefined
  );
}

/** Papan tulis di ruang yang sama, untuk disisipkan ke halaman. */
export function useBoards(
  spaceId: string,
  enabled: boolean,
): { id: string; title: string }[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!enabled) return undefined;
    const rows = await db.rows('whiteboards').where('space_id').equals(spaceId).toArray();
    return rows
      .filter((b) => b.deleted_at === null)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map(({ id, title }) => ({ id, title }));
  }, [db, spaceId, enabled]);
}
