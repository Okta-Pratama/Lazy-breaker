import {
  checkBookFile,
  type BookCatalogRow,
  type BookFileFormat,
  type RowOf,
} from '@lazy-breaker/core';
import {
  bookCoverPath,
  bookFilePath,
  BookStorageError,
  type BookStorage,
  type Repository,
} from '@lazy-breaker/db';
import type { BookFilesPort } from '@lazy-breaker/platform';
import { titleFromFileName, type ExtractMetadata } from './metadata';

export type AddBookFailure =
  'format' | 'too-large' | 'empty' | 'offline' | 'server-too-large' | 'upload-failed';

export type AddBookResult =
  { ok: true; book: RowOf<'books'> } | { ok: false; reason: AddBookFailure };

export interface AddBookDeps {
  books: Repository<'books'>;
  storage: BookStorage;
  cache: BookFilesPort;
  extract: ExtractMetadata;
  userId: string;
  newId: () => string;
  now: () => number;
}

const storageFailure = (error: unknown): AddBookFailure => {
  if (!(error instanceof BookStorageError)) return 'upload-failed';
  if (error.code === 'offline') return 'offline';
  if (error.code === 'too-large') return 'server-too-large';
  return 'upload-failed';
};

/**
 * Tambah buku dari file (07 §3.1). Urutan: validasi → metadata → UNGGAH FILE → baris `books`
 * → sampul. Jika unggah file gagal, tidak ada baris yang dibuat: tidak ada buku "yatim" tanpa
 * file (Fokus Review 4). Sampul gagal = buku tetap ada, tanpa sampul.
 */
export async function addUploadedBook(file: File, deps: AddBookDeps): Promise<AddBookResult> {
  const check = checkBookFile(file);
  if (!check.ok) return { ok: false, reason: check.reason };
  const format: BookFileFormat = check.format;

  // Metadata rusak tidak boleh menghalangi: pakai nama file.
  const meta = await deps.extract(file, format).catch(() => null);
  const bookId = deps.newId();
  const filePath = bookFilePath(deps.userId, bookId, format);

  try {
    await deps.storage.uploadBook(filePath, file, format);
  } catch (error) {
    return { ok: false, reason: storageFailure(error) };
  }

  let book = await deps.books.create(
    {
      title: (meta?.title ?? titleFromFileName(file.name)).slice(0, 300),
      author: meta?.author?.slice(0, 200) ?? null,
      language: meta?.language?.slice(0, 10) ?? 'id',
      format,
      source: 'upload',
      file_path: filePath,
      cover_path: null,
      external_url: null,
      file_size_bytes: file.size,
      total_pages: meta?.totalPages ?? null,
    },
    { id: bookId },
  );

  // Buku baru langsung tersedia offline di perangkat yang mengunggahnya.
  await deps.cache.put(bookId, file, deps.now()).catch(() => undefined);

  if (meta?.cover) {
    const coverPath = bookCoverPath(deps.userId, bookId);
    try {
      await deps.storage.uploadCover(coverPath, meta.cover);
      book = await deps.books.update(bookId, { cover_path: coverPath });
    } catch {
      // Tanpa sampul tetap boleh.
    }
  }
  return { ok: true, book };
}

/** Tambah buku dari katalog bersama: baris `books` milik sendiri, file tetap di URL katalog. */
export async function addCatalogBook(
  entry: BookCatalogRow,
  books: Repository<'books'>,
): Promise<RowOf<'books'>> {
  const existing = await books.list(
    (b) => b.deleted_at === null && b.source === 'insbook' && b.external_url === entry.external_url,
  );
  if (existing[0]) return existing[0];
  return books.create({
    title: entry.title,
    author: entry.author,
    language: entry.language,
    format: entry.format,
    source: 'insbook',
    file_path: null,
    cover_path: null,
    external_url: entry.external_url,
    file_size_bytes: null,
    total_pages: null,
  });
}

/** Tambah buku dari tautan PDF/EPUB publik. */
export function addLinkBook(
  input: { url: string; title: string; author: string | null; format: BookFileFormat },
  books: Repository<'books'>,
): Promise<RowOf<'books'>> {
  return books.create({
    title: input.title,
    author: input.author,
    language: 'id',
    format: input.format,
    source: 'link',
    file_path: null,
    cover_path: null,
    external_url: input.url,
    file_size_bytes: null,
    total_pages: null,
  });
}

/** Tebak format dari URL; default PDF. */
export function formatFromUrl(url: string): BookFileFormat {
  return /\.epub(\?|#|$)/i.test(url) ? 'epub' : 'pdf';
}
