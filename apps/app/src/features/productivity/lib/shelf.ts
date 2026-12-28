import type { NotebookItem } from '@/features/notebooks';
import type { WhiteboardRow } from '@/features/workspace';

export type ShelfSort = 'updated' | 'title' | 'created';
export const SHELF_SORTS: readonly ShelfSort[] = ['updated', 'title', 'created'];

interface Common {
  id: string;
  title: string;
  created: string;
  updated: string;
  pinned: boolean;
}
export type ShelfEntry =
  | (Common & { kind: 'book'; item: NotebookItem })
  | (Common & { kind: 'board'; row: WhiteboardRow });

/** Buku dan papan tulis dalam satu rak: yang disematkan dulu, lalu sesuai urutan pilihan. */
export function shelfEntries(
  books: readonly NotebookItem[],
  boards: readonly WhiteboardRow[],
  sort: ShelfSort,
  locale: string,
): ShelfEntry[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  const entries: ShelfEntry[] = [
    ...books.map((item) => ({
      kind: 'book' as const,
      id: item.row.id,
      title: item.row.title,
      created: item.row.created_at,
      updated: item.editedAt,
      pinned: false,
      item,
    })),
    ...boards.map((row) => ({
      kind: 'board' as const,
      id: row.id,
      title: row.title,
      created: row.created_at,
      updated: row.updated_at,
      pinned: row.is_pinned,
      row,
    })),
  ];
  return entries.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (sort === 'title') return collator.compare(a.title, b.title);
    return b[sort].localeCompare(a[sort]);
  });
}

export function searchShelf(entries: ShelfEntry[], query: string, locale: string): ShelfEntry[] {
  const q = query.trim().toLocaleLowerCase(locale);
  return q ? entries.filter((e) => e.title.toLocaleLowerCase(locale).includes(q)) : entries;
}
