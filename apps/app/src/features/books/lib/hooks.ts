import {
  parseLocation,
  uiSettingsSchema,
  type LibraryItem,
  type RowOf,
  type UiSettings,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useOnline } from '@/shared/use-online';
import { syncCatalogToLibrary } from './add-book';
import { updateUiSettings, type UiSettingsUpdate } from './ui-settings';

type BookRow = RowOf<'books'>;
type ProgressRow = RowOf<'reading_progress'>;
type AnnotationRow = RowOf<'book_annotations'>;

export interface LibraryData {
  items: LibraryItem[];
  books: Map<string, BookRow>;
  progress: Map<string, ProgressRow>;
}

/** Buku + progres milik pengguna, langsung dari Dexie (ikut berubah setelah sync). */
export function useLibrary(): LibraryData | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const books = (await db.rows('books').toArray()).filter((b) => b.deleted_at === null);
    const progressRows = (await db.rows('reading_progress').toArray()).filter(
      (p) => p.deleted_at === null,
    );
    const progress = new Map(progressRows.map((p) => [p.book_id, p]));
    const items: LibraryItem[] = books.map((b) => {
      const p = progress.get(b.id);
      return {
        id: b.id,
        title: b.title,
        author: b.author,
        percent: p?.percent ?? 0,
        lastReadAt: p?.last_read_at ?? null,
        finishedAt: p?.finished_at ?? null,
        createdAt: b.created_at,
      };
    });
    return { items, books: new Map(books.map((b) => [b.id, b])), progress };
  }, [db]);
}

export interface BookData {
  book: BookRow | null;
  progress: ProgressRow | null;
  annotations: AnnotationRow[];
}

/** Satu buku + progres + anotasinya. `book: null` = tidak ada / sudah dihapus. */
export function useBook(id: string | undefined): BookData | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!id) return { book: null, progress: null, annotations: [] };
    const book = await db.rows('books').get(id);
    if (!book || book.deleted_at !== null) return { book: null, progress: null, annotations: [] };
    const progress =
      (await db.rows('reading_progress').toArray()).find(
        (p) => p.book_id === id && p.deleted_at === null,
      ) ?? null;
    const annotations = (await db.rows('book_annotations').toArray()).filter(
      (a) => a.book_id === id && a.deleted_at === null,
    );
    return { book, progress, annotations };
  }, [db, id]);
}

export interface AnnotationGroup {
  book: BookRow;
  items: AnnotationRow[];
}

/** Anotasi lintas buku, dikelompokkan per buku (paritas Insbook: tab Notes/Highlights/Bookmarks). */
export function useAllAnnotations(kind: AnnotationRow['kind']): AnnotationGroup[] | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const books = new Map(
      (await db.rows('books').toArray()).filter((b) => b.deleted_at === null).map((b) => [b.id, b]),
    );
    const groups = new Map<string, AnnotationGroup>();
    const rows = (await db.rows('book_annotations').toArray())
      .filter((a) => a.kind === kind && a.deleted_at === null)
      .sort((a, b) => sortKey(a) - sortKey(b) || a.created_at.localeCompare(b.created_at));
    for (const row of rows) {
      const book = books.get(row.book_id);
      if (!book) continue;
      const group = groups.get(book.id) ?? { book, items: [] };
      group.items.push(row);
      groups.set(book.id, group);
    }
    return [...groups.values()].sort((a, b) => a.book.title.localeCompare(b.book.title, 'id'));
  }, [db, kind]);
}

/** Pernah membuat catatan, sorotan, atau penanda; tanpa itu halamannya tidak ditawarkan. */
export function useHasAnnotations(): boolean {
  const { db } = useData();
  return (
    useLiveRows(
      async () =>
        (await db
          .rows('book_annotations')
          .filter((a) => a.deleted_at === null)
          .first()) !== undefined,
      [db],
    ) ?? false
  );
}

/** Urutan anotasi: catatan umum dulu, lalu menurut halaman. */
function sortKey(row: AnnotationRow): number {
  const location = parseLocation(row.location);
  if (location?.kind === 'book') return 0;
  if (location?.kind === 'page' || location?.kind === 'pdf-highlight') return location.page;
  return Number.MAX_SAFE_INTEGER;
}

/** Pengaturan UI tersinkron (label highlight, dsb.) dengan default lengkap. */
export function useUiSettings(): { ui: UiSettings; row: RowOf<'user_settings'> | null } {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  // Di-memo per baris: objek baru di setiap render membuat efek yang bergantung pada `ui.reader`
  // berjalan ulang walau nilainya sama.
  const ui = useMemo(() => {
    const parsed = uiSettingsSchema.safeParse(row?.ui ?? {});
    return parsed.success ? parsed.data : uiSettingsSchema.parse({});
  }, [row]);
  return { ui, row: row ?? null };
}

/** Mengubah `user_settings.ui` lewat antrean (lihat `updateUiSettings`); aman untuk klik beruntun. */
export function useUpdateUiSettings(): (update: UiSettingsUpdate) => void {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    (update: UiSettingsUpdate) => {
      if (!repo || !userId) return;
      updateUiSettings(db, repo, userId, update).catch((error: unknown) => {
        console.warn('Pengaturan gagal disimpan', error);
      });
    },
    [db, repo, userId],
  );
}

/** Menit Membaca dari productivity settings (`readerIdlePauseMinutes`). */
export function useReaderIdleMinutes(): number {
  const { db, session } = useData();
  const userId = session?.userId;
  const value = useLiveRows(async () => {
    if (!userId) return 3;
    const row = await db.rows('user_settings').get(userId);
    const raw = (row?.productivity as { readerIdlePauseMinutes?: unknown } | undefined)
      ?.readerIdlePauseMinutes;
    return typeof raw === 'number' && raw > 0 ? raw : 3;
  }, [db, userId]);
  return value ?? 3;
}

/** URL sampul dari bucket privat (bertanda tangan 1 jam, disimpan di cache react-query). */
/** URL sampul bertanda tangan berlaku 1 jam (book-storage): diperbarui sebelum kedaluwarsa. */
const COVER_REFRESH_MS = 50 * 60 * 1000;

export function useCoverUrl(coverPath: string | null): {
  url: string | null;
  /** Minta URL baru (mis. gambar gagal dimuat karena URL lama kedaluwarsa). */
  refresh: () => void;
} {
  const { books } = useData();
  const online = useOnline();
  const query = useQuery({
    queryKey: ['book-cover', coverPath],
    queryFn: () => books.storage.coverUrl(coverPath ?? ''),
    enabled: coverPath !== null && online,
    staleTime: COVER_REFRESH_MS,
    // Halaman yang terbuka lebih dari sejam (mis. pustaka di tab yang ditinggal) tetap dapat URL baru.
    refetchInterval: COVER_REFRESH_MS,
    gcTime: 55 * 60 * 1000,
    retry: false,
  });
  const { refetch } = query;
  const refresh = useCallback(() => void refetch(), [refetch]);
  return { url: query.data ?? null, refresh };
}

export function useIsCatalogAdmin(): boolean {
  const { books, session } = useData();
  const online = useOnline();
  const query = useQuery({
    queryKey: ['catalog-admin', session?.userId],
    queryFn: () => books.catalog.isAdmin(),
    enabled: online && Boolean(session?.userId),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  return query.data === true;
}

export function useCatalog(enabled: boolean) {
  const { books } = useData();
  return useQuery({
    queryKey: ['book-catalog'],
    queryFn: () => books.catalog.list(),
    enabled,
    retry: false,
  });
}

/**
 * Pustaka = katalog (About #66): saat online, katalog terbaru disalin ke pustaka pengguna.
 * Offline, pustaka tetap tampil dari Dexie (buku dari sinkron terakhir).
 */
export function useCatalogLibrary() {
  const { session } = useData();
  const online = useOnline();
  const repo = useRepository('books');
  const catalog = useCatalog(online && Boolean(session));
  // Antre: refetch katalog bisa datang saat sinkron sebelumnya belum selesai.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const userId = session?.userId;
  useEffect(() => {
    const entries = catalog.data;
    if (!entries || !repo || !userId) return;
    queue.current = queue.current
      .then(() => syncCatalogToLibrary(entries, repo, userId))
      .catch((error: unknown) => {
        console.error('Gagal menyamakan pustaka dengan katalog', error);
      });
  }, [catalog.data, repo, userId]);
  return { online, failed: online && catalog.isError };
}

/** Apakah file buku tersedia offline di perangkat ini; `refresh` setelah cache berubah. */
export function useOfflineAvailable(bookId: string | undefined) {
  const platform = usePlatform();
  const [state, setState] = useState<{ available: boolean; size: number } | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!bookId) return;
    let cancelled = false;
    platform.bookFiles
      .get(bookId)
      .then((file) => {
        if (!cancelled) setState({ available: file !== null, size: file?.size ?? 0 });
      })
      .catch(() => {
        if (!cancelled) setState({ available: false, size: 0 });
      });
    return () => {
      cancelled = true;
    };
  }, [platform, bookId, version]);
  return { state, refresh: () => setVersion((v) => v + 1) };
}
