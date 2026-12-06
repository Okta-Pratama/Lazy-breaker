import { checkBookFile, deterministicId, type BookCatalogRow } from '@lazy-breaker/core';
import {
  BookStorageError,
  CatalogError,
  catalogCoverPath,
  catalogFilePath,
  GatewayNetworkError,
  RLS_DENIED,
  type BookCatalog,
  type BookStorage,
  type Repository,
} from '@lazy-breaker/db';
import { titleFromFileName, type ExtractMetadata } from './metadata';

/** `forbidden` = server menolak: admin perlu memasukkan password lagi (About #64). */
export type CatalogUploadFailure =
  'format' | 'too-large' | 'empty' | 'offline' | 'server-too-large' | 'forbidden' | 'upload-failed';

export type CatalogUploadResult =
  { ok: true; entry: BookCatalogRow } | { ok: false; reason: CatalogUploadFailure };

export interface CatalogUploadDeps {
  catalog: BookCatalog;
  storage: BookStorage;
  extract: ExtractMetadata;
  newId: () => string;
}

/** Arti error dari Storage/katalog untuk pesan ke admin. */
export function catalogFailure(error: unknown): CatalogUploadFailure {
  if (error instanceof BookStorageError) {
    if (error.code === 'offline') return 'offline';
    if (error.code === 'too-large') return 'server-too-large';
    if (error.code === 'forbidden') return 'forbidden';
    return 'upload-failed';
  }
  if (error instanceof GatewayNetworkError) return 'offline';
  if (error instanceof CatalogError && error.code === RLS_DENIED) return 'forbidden';
  return 'upload-failed';
}

/**
 * Admin mengunggah buku ke katalog (About #62). Urutan: validasi → metadata → UNGGAH FILE →
 * sampul → baris katalog. Jika baris gagal dibuat, file yang sudah terunggah dihapus lagi,
 * jadi tidak ada entri katalog tanpa file maupun file tanpa entri. Sampul gagal = tanpa sampul.
 */
export async function uploadCatalogBook(
  file: File,
  deps: CatalogUploadDeps,
): Promise<CatalogUploadResult> {
  const check = checkBookFile(file);
  if (!check.ok) return { ok: false, reason: check.reason };
  const format = check.format;

  // Metadata rusak tidak boleh menghalangi: pakai nama file.
  const meta = await deps.extract(file, format).catch(() => null);
  const id = deps.newId();
  const filePath = catalogFilePath(id, format);

  try {
    await deps.storage.uploadBook(filePath, file, format);
  } catch (error) {
    return { ok: false, reason: catalogFailure(error) };
  }

  let coverPath: string | null = null;
  if (meta?.cover) {
    try {
      await deps.storage.uploadCover(catalogCoverPath(id), meta.cover);
      coverPath = catalogCoverPath(id);
    } catch {
      // Tanpa sampul tetap boleh.
    }
  }

  try {
    const entry = await deps.catalog.create({
      id,
      title: (meta?.title ?? titleFromFileName(file.name)).slice(0, 300),
      author: meta?.author?.slice(0, 200) ?? null,
      language: meta?.language?.slice(0, 10) ?? 'id',
      format,
      file_path: filePath,
      cover_path: coverPath,
      file_size_bytes: file.size,
      total_pages: meta?.totalPages ?? null,
    });
    return { ok: true, entry };
  } catch (error) {
    // Jawaban hilang (koneksi putus) bukan berarti gagal: baris mungkin sudah tersimpan, dan
    // entri katalog tanpa file jauh lebih buruk daripada file yatim. Jadi file dibiarkan.
    // Ditolak RLS → penghapusan juga ditolak (Storage butuh konfirmasi yang sama); file yatim
    // seperti ini menunggu pembersihan server (Condition §4).
    if (!(error instanceof GatewayNetworkError)) {
      await deps.storage
        .remove({ files: [filePath], covers: coverPath ? [coverPath] : [] })
        .catch(() => undefined);
    }
    return { ok: false, reason: catalogFailure(error) };
  }
}

/**
 * Katalog = pustaka pembaca (About #66): setiap buku katalog punya baris `books` milik pengguna,
 * jadi progres & anotasi tetap pribadi dan daftar bukunya tetap tampil saat offline. Id baris
 * deterministik (pengguna + katalog) supaya dua perangkat yang menyinkronkan bersamaan membuat
 * baris yang SAMA, bukan ganda. Judul/penulis mengikuti katalog; buku yang dihapus admin hilang
 * dari pustaka (progres di server tetap ada).
 */
export async function syncCatalogToLibrary(
  entries: readonly BookCatalogRow[],
  books: Repository<'books'>,
  userId: string,
): Promise<void> {
  const rows = await books.list((b) => b.deleted_at === null);
  const byCatalog = new Map(rows.map((b) => [b.catalog_id, b]));
  const active = new Set(entries.map((e) => e.id));

  for (const entry of entries) {
    const row = byCatalog.get(entry.id);
    if (!row) {
      await books.create(
        {
          title: entry.title,
          author: entry.author,
          language: entry.language,
          format: entry.format,
          source: 'catalog',
          catalog_id: entry.id,
          file_path: entry.file_path,
          cover_path: entry.cover_path,
          file_size_bytes: entry.file_size_bytes,
          total_pages: entry.total_pages,
        },
        { id: deterministicId(['book', userId, entry.id]) },
      );
    } else if (row.title !== entry.title || row.author !== entry.author) {
      await books.update(row.id, { title: entry.title, author: entry.author });
    }
  }
  for (const row of rows) {
    if (!active.has(row.catalog_id)) await books.softDelete(row.id);
  }
}
