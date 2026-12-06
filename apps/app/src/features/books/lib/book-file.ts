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
}

/**
 * File buku untuk reader: cache perangkat → Storage (file katalog). Hasil unduhan disimpan ke
 * cache supaya pembukaan berikutnya bisa offline (07 §3.4).
 */
export async function loadBookFile(book: RowOf<'books'>, deps: BookFileDeps): Promise<Blob> {
  const cached = await deps.cache.get(book.id).catch(() => null);
  if (cached) return cached.blob;

  let blob: Blob;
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

  // Cache gagal (penyimpanan penuh) tidak boleh menghalangi membaca.
  await deps.cache.put(book.id, blob, deps.now()).catch(() => undefined);
  return blob;
}
