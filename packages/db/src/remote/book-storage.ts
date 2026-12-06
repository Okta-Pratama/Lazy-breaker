import type { BookFileFormat } from '@lazy-breaker/core';
import type { LbSupabaseClient } from './supabase-client';

/**
 * Bucket privat. Buku hanya berasal dari katalog admin (About #62): file & sampul ada di folder
 * `catalog/`, dibaca semua pengguna login dan ditulis admin yang baru memasukkan password.
 */
export const BOOK_FILES_BUCKET = 'book-files';
export const BOOK_COVERS_BUCKET = 'book-covers';

export const BOOK_MIME: Record<BookFileFormat, string> = {
  pdf: 'application/pdf',
  epub: 'application/epub+zip',
};

/** Harus sama dengan constraint `book_catalog_file_path_check`. */
export const catalogFilePath = (catalogId: string, format: BookFileFormat) =>
  `catalog/${catalogId}.${format}`;

/** Harus sama dengan constraint `book_catalog_cover_path_check`. */
export const catalogCoverPath = (catalogId: string) => `catalog/${catalogId}.jpg`;

export type BookStorageErrorCode =
  'offline' | 'too-large' | 'unsupported-type' | 'not-found' | 'forbidden' | 'unknown';

export class BookStorageError extends Error {
  constructor(
    readonly code: BookStorageErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'BookStorageError';
  }
}

interface StorageFailure {
  message: string;
  status?: number | string;
  statusCode?: number | string;
  name?: string;
}

/** Terjemahkan error storage-js ke kode yang bisa ditampilkan dengan pesan ramah. */
export function classifyStorageError(error: StorageFailure): BookStorageError {
  const status = Number(error.status ?? error.statusCode ?? 0);
  const text = error.message.toLowerCase();
  if (status === 413 || text.includes('maximum allowed size') || text.includes('too large')) {
    return new BookStorageError('too-large', error.message);
  }
  if (text.includes('mime type')) {
    return new BookStorageError('unsupported-type', error.message);
  }
  if (status === 404 || text.includes('not found')) {
    return new BookStorageError('not-found', error.message);
  }
  if (status === 401 || status === 403 || text.includes('row-level security')) {
    return new BookStorageError('forbidden', error.message);
  }
  if (
    status === 0 &&
    (error.name === 'StorageUnknownError' || text.includes('fetch') || text.includes('network'))
  ) {
    return new BookStorageError('offline', error.message);
  }
  return new BookStorageError('unknown', error.message);
}

/** File buku & sampul di Supabase Storage. File TIDAK lewat sync engine (rencana Fase 2). */
export interface BookStorage {
  uploadBook(path: string, file: Blob, format: BookFileFormat): Promise<void>;
  uploadCover(path: string, image: Blob): Promise<void>;
  downloadBook(path: string): Promise<Blob>;
  /** URL bertanda tangan (berlaku 1 jam) untuk menampilkan sampul dari bucket privat. */
  coverUrl(path: string): Promise<string>;
  remove(paths: { files?: string[]; covers?: string[] }): Promise<void>;
}

const COVER_URL_SECONDS = 60 * 60;

export class SupabaseBookStorage implements BookStorage {
  constructor(private readonly client: LbSupabaseClient) {}

  private async call<T>(
    request: () => Promise<{ data: T; error: null } | { data: null; error: StorageFailure }>,
  ): Promise<T> {
    let reply: { data: T; error: null } | { data: null; error: StorageFailure };
    try {
      reply = await request();
    } catch (error) {
      // fetch() melempar TypeError saat offline.
      throw new BookStorageError('offline', error instanceof Error ? error.message : String(error));
    }
    if (reply.error) throw classifyStorageError(reply.error);
    return reply.data;
  }

  async uploadBook(path: string, file: Blob, format: BookFileFormat): Promise<void> {
    // storage-js memakai tipe milik Blob (bukan opsi contentType), dan File dari pemilih file
    // sering bertipe kosong untuk EPUB di Windows. Bungkus ulang dengan tipe yang benar; ini
    // tidak menyalin isi file.
    const typed = new Blob([file], { type: BOOK_MIME[format] });
    await this.call(() =>
      this.client.storage
        .from(BOOK_FILES_BUCKET)
        .upload(path, typed, { contentType: BOOK_MIME[format], upsert: true }),
    );
  }

  async uploadCover(path: string, image: Blob): Promise<void> {
    await this.call(() =>
      this.client.storage
        .from(BOOK_COVERS_BUCKET)
        .upload(path, image.type ? image : new Blob([image], { type: 'image/jpeg' }), {
          contentType: image.type || 'image/jpeg',
          upsert: true,
        }),
    );
  }

  downloadBook(path: string): Promise<Blob> {
    return this.call<Blob>(() => this.client.storage.from(BOOK_FILES_BUCKET).download(path));
  }

  async coverUrl(path: string): Promise<string> {
    const data = await this.call<{ signedUrl: string }>(() =>
      this.client.storage.from(BOOK_COVERS_BUCKET).createSignedUrl(path, COVER_URL_SECONDS),
    );
    return data.signedUrl;
  }

  async remove({ files = [], covers = [] }: { files?: string[]; covers?: string[] }) {
    if (files.length > 0) {
      await this.call(() => this.client.storage.from(BOOK_FILES_BUCKET).remove(files));
    }
    if (covers.length > 0) {
      await this.call(() => this.client.storage.from(BOOK_COVERS_BUCKET).remove(covers));
    }
  }
}
