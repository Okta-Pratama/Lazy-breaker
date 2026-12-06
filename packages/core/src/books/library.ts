/** Ringkasan satu buku untuk daftar perpustakaan (gabungan `books` + `reading_progress`). */
export interface LibraryItem {
  id: string;
  title: string;
  author: string | null;
  percent: number;
  lastReadAt: string | null;
  finishedAt: string | null;
  createdAt: string;
}

export type Shelf = 'reading' | 'finished' | 'all';
export type LibrarySort = 'recent' | 'title' | 'progress';

export interface LibraryQuery {
  shelf: Shelf;
  query: string;
  sort: LibrarySort;
}

function inShelf(book: LibraryItem, shelf: Shelf): boolean {
  if (shelf === 'finished') return book.finishedAt !== null;
  if (shelf === 'reading') return book.finishedAt === null && book.lastReadAt !== null;
  return true;
}

const collator = new Intl.Collator('id', { sensitivity: 'base', numeric: true });

// Buku yang belum pernah dibuka diurutkan menurut waktu ditambahkan.
const recency = (book: LibraryItem) => book.lastReadAt ?? book.createdAt;

const comparators: Record<LibrarySort, (a: LibraryItem, b: LibraryItem) => number> = {
  recent: (a, b) => (recency(b) < recency(a) ? -1 : recency(b) > recency(a) ? 1 : 0),
  title: (a, b) => collator.compare(a.title, b.title),
  progress: (a, b) => b.percent - a.percent || collator.compare(a.title, b.title),
};

/** Rak + pencarian (judul/penulis) + urutan untuk halaman perpustakaan (07 §3.1). */
export function shelfBooks(
  books: readonly LibraryItem[],
  { shelf, query, sort }: LibraryQuery,
): LibraryItem[] {
  const needle = query.trim().toLocaleLowerCase('id');
  return books
    .filter((book) => inShelf(book, shelf))
    .filter(
      (book) =>
        needle === '' ||
        book.title.toLocaleLowerCase('id').includes(needle) ||
        (book.author?.toLocaleLowerCase('id').includes(needle) ?? false),
    )
    .sort(comparators[sort]);
}

/** Batas unggah Supabase Free per file (About #63). */
export const MAX_BOOK_FILE_BYTES = 50 * 1024 * 1024;

export type BookFileFormat = 'pdf' | 'epub';

export type BookFileCheck =
  { ok: true; format: BookFileFormat } | { ok: false; reason: 'format' | 'too-large' | 'empty' };

/** Validasi sebelum upload (07 §3.1: EPUB/PDF, maks 50 MB), supaya tidak membuang kuota upload. */
export function checkBookFile(file: { name: string; size: number }): BookFileCheck {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension !== 'pdf' && extension !== 'epub') return { ok: false, reason: 'format' };
  if (file.size <= 0) return { ok: false, reason: 'empty' };
  if (file.size > MAX_BOOK_FILE_BYTES) return { ok: false, reason: 'too-large' };
  return { ok: true, format: extension };
}
