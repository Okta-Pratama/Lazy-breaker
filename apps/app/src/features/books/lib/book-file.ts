import type { RowOf } from '@lazy-breaker/core';
import { BookStorageError, type BookStorage } from '@lazy-breaker/db';
import type { BookFilesPort } from '@lazy-breaker/platform';

export type BookFileErrorCode = 'offline' | 'not-found' | 'fetch-failed';

export class BookFileError extends Error {
  constructor(
    readonly code: BookFileErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'BookFileError';
  }
}

export interface BookFileDeps {
  storage: BookStorage;
  cache: BookFilesPort;
  now: () => number;
  /** Unduh buku dari tautan luar (katalog Insbook / tautan). Disuntikkan di tes. */
  fetchUrl?: (url: string) => Promise<Blob>;
}

async function defaultFetch(url: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new BookFileError('offline', error instanceof Error ? error.message : String(error));
  }
  if (!response.ok) throw new BookFileError('fetch-failed', `HTTP ${String(response.status)}`);
  return response.blob();
}

/**
 * File buku untuk reader: cache perangkat → Storage (upload sendiri) → tautan luar.
 * Hasil unduhan disimpan ke cache supaya pembukaan berikutnya bisa offline (07 §3.4).
 */
export async function loadBookFile(book: RowOf<'books'>, deps: BookFileDeps): Promise<Blob> {
  const cached = await deps.cache.get(book.id).catch(() => null);
  if (cached) return cached.blob;

  let blob: Blob;
  if (book.file_path) {
    try {
      blob = await deps.storage.downloadBook(book.file_path);
    } catch (error) {
      if (error instanceof BookStorageError) {
        throw new BookFileError(
          error.code === 'offline'
            ? 'offline'
            : error.code === 'not-found'
              ? 'not-found'
              : 'fetch-failed',
          error.message,
        );
      }
      throw error;
    }
  } else if (book.external_url) {
    blob = await (deps.fetchUrl ?? defaultFetch)(book.external_url);
  } else {
    throw new BookFileError('not-found', 'Buku tidak punya file maupun tautan');
  }

  // Cache gagal (penyimpanan penuh) tidak boleh menghalangi membaca.
  await deps.cache.put(book.id, blob, deps.now()).catch(() => undefined);
  return blob;
}
