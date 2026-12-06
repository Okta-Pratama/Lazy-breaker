import { newId, type RowOf } from '@lazy-breaker/core';
import {
  BookStorageError,
  createRepository,
  GatewayNetworkError,
  LazyBreakerDb,
} from '@lazy-breaker/db';
import type { BookFilesPort, CachedBookFile } from '@lazy-breaker/platform';
import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeBookStorage, FakeCatalog } from '@/test/fake-books';
import { addCatalogBook, uploadCatalogBook, type CatalogUploadDeps } from './add-book';
import { ADMIN_CONFIRM_MS, isAdminConfirmed, markAdminConfirmed } from './admin-confirm';
import { BookFileError, loadBookFile } from './book-file';
import { readEpubMetadata } from './epub-metadata';
import { titleFromFileName, type BookMetadata } from './metadata';

const USER = '11111111-1111-4111-8111-111111111111';
const CATALOG_ID = '0193a3b0-0000-7000-8000-000000000001';

class MemoryFiles implements BookFilesPort {
  readonly map = new Map<string, CachedBookFile>();
  get(id: string) {
    return Promise.resolve(this.map.get(id) ?? null);
  }
  put(id: string, blob: Blob, cachedAt: number) {
    this.map.set(id, { blob, size: blob.size, cachedAt });
    return Promise.resolve();
  }
  remove(id: string) {
    this.map.delete(id);
    return Promise.resolve();
  }
  keys() {
    return Promise.resolve([...this.map.keys()]);
  }
  size() {
    return Promise.resolve([...this.map.values()].reduce((n, f) => n + f.size, 0));
  }
  clear() {
    this.map.clear();
    return Promise.resolve();
  }
}

const noMeta: BookMetadata = {
  title: null,
  author: null,
  language: null,
  totalPages: null,
  cover: null,
};

let db: LazyBreakerDb;
let n = 0;
let storage: FakeBookStorage;
let catalog: FakeCatalog;
let cache: MemoryFiles;
let deps: CatalogUploadDeps;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-books-lib-${String(++n)}`);
  await db.open();
  storage = new FakeBookStorage();
  catalog = new FakeCatalog();
  catalog.admin = true;
  catalog.confirmed = true;
  cache = new MemoryFiles();
  deps = {
    catalog,
    storage,
    extract: () => Promise.resolve({ ...noMeta, title: 'Atomic Habits', totalPages: 320 }),
    newId: () => CATALOG_ID,
  };
});

afterEach(async () => {
  await db.delete();
});

const pdfFile = (name = 'buku.pdf', body = '%PDF-1.4') =>
  new File([body], name, { type: 'application/pdf' });

describe('uploadCatalogBook', () => {
  it('unggah file ke catalog/{id}.pdf, lalu buat entri katalog dengan id yang sama', async () => {
    const result = await uploadCatalogBook(pdfFile(), deps);
    if (!result.ok) throw new Error(result.reason);
    expect(result.entry).toMatchObject({
      id: CATALOG_ID,
      title: 'Atomic Habits',
      total_pages: 320,
      file_path: `catalog/${CATALOG_ID}.pdf`,
      file_size_bytes: 8,
    });
    expect(storage.files.has(`catalog/${CATALOG_ID}.pdf`)).toBe(true);
  });

  it('upload gagal (offline) → tidak ada entri katalog', async () => {
    storage.failNext = new BookStorageError('offline', 'Failed to fetch');
    expect(await uploadCatalogBook(pdfFile(), deps)).toEqual({ ok: false, reason: 'offline' });
    expect(catalog.rows).toHaveLength(0);
  });

  it('server menolak ukuran (batas paket Supabase) → pesan khusus', async () => {
    storage.failNext = new BookStorageError('too-large', 'Payload too large');
    expect(await uploadCatalogBook(pdfFile(), deps)).toEqual({
      ok: false,
      reason: 'server-too-large',
    });
  });

  it('Storage menolak (password admin kedaluwarsa) → forbidden', async () => {
    storage.failNext = new BookStorageError('forbidden', 'row-level security');
    expect(await uploadCatalogBook(pdfFile(), deps)).toEqual({ ok: false, reason: 'forbidden' });
  });

  it('entri katalog ditolak → file yang sudah terunggah dihapus lagi', async () => {
    catalog.confirmed = false;
    deps.extract = () =>
      Promise.resolve({ ...noMeta, cover: new Blob(['jpg'], { type: 'image/jpeg' }) });
    expect(await uploadCatalogBook(pdfFile(), deps)).toEqual({ ok: false, reason: 'forbidden' });
    expect(storage.files.size).toBe(0);
    expect(storage.covers.size).toBe(0);
  });

  it('jawaban server hilang saat membuat entri → file TIDAK dihapus (entri mungkin sudah tersimpan)', async () => {
    vi.spyOn(catalog, 'create').mockRejectedValueOnce(new GatewayNetworkError());
    expect(await uploadCatalogBook(pdfFile(), deps)).toEqual({ ok: false, reason: 'offline' });
    expect(storage.files.size).toBe(1);
  });

  it('format salah ditolak sebelum mengunggah apa pun', async () => {
    const result = await uploadCatalogBook(new File(['x'], 'catatan.docx'), deps);
    expect(result).toEqual({ ok: false, reason: 'format' });
    expect(storage.calls).toEqual([]);
  });

  it('metadata gagal dibaca → judul dari nama file', async () => {
    deps.extract = () => Promise.reject(new Error('PDF rusak'));
    const result = await uploadCatalogBook(pdfFile('deep_work-cal-newport.pdf'), deps);
    expect(result.ok && result.entry.title).toBe('deep work cal newport');
  });

  it('sampul diunggah ke catalog/{id}.jpg; sampul gagal tidak menggagalkan buku', async () => {
    deps.extract = () =>
      Promise.resolve({ ...noMeta, cover: new Blob(['jpg'], { type: 'image/jpeg' }) });
    const ok = await uploadCatalogBook(pdfFile(), deps);
    expect(ok.ok && ok.entry.cover_path).toBe(`catalog/${CATALOG_ID}.jpg`);

    storage.uploadCover = () => Promise.reject(new BookStorageError('unknown', 'x'));
    deps.newId = () => '0193a3b0-0000-7000-8000-000000000002';
    const noCover = await uploadCatalogBook(pdfFile(), deps);
    expect(noCover.ok && noCover.entry.cover_path).toBeNull();
  });
});

describe('admin-confirm', () => {
  it('berlaku 14 menit untuk pengguna yang sama saja', () => {
    markAdminConfirmed(USER, 1000);
    expect(isAdminConfirmed(USER, 1000 + ADMIN_CONFIRM_MS - 1)).toBe(true);
    expect(isAdminConfirmed(USER, 1000 + ADMIN_CONFIRM_MS)).toBe(false);
    expect(isAdminConfirmed('lain', 1000)).toBe(false);
  });
});

describe('addCatalogBook', () => {
  const entry = {
    id: CATALOG_ID,
    title: 'Filsafat Teras',
    author: 'Henry Manampiring',
    language: 'id',
    format: 'pdf' as const,
    file_path: `catalog/${CATALOG_ID}.pdf`,
    cover_path: `catalog/${CATALOG_ID}.jpg`,
    file_size_bytes: 2048,
    total_pages: 320,
    created_by: null,
    created_at: '2026-12-06T00:00:00Z',
    updated_at: '2026-12-06T00:00:00Z',
    deleted_at: null,
  };

  it('membuat buku milik sendiri dari katalog (data file disalin), tidak ganda', async () => {
    let clock = Date.UTC(2026, 11, 6);
    const books = createRepository(db, 'books', {
      now: () => (clock += 1000),
      newId,
      userId: () => USER,
    });
    const first = await addCatalogBook(entry, books);
    const second = await addCatalogBook(entry, books);
    expect(first).toMatchObject({
      source: 'catalog',
      catalog_id: CATALOG_ID,
      file_path: entry.file_path,
      cover_path: entry.cover_path,
      total_pages: 320,
    });
    expect(second.id).toBe(first.id);
  });
});

describe('loadBookFile', () => {
  const book = (over: Partial<RowOf<'books'>>): RowOf<'books'> => ({
    id: 'b1',
    user_id: USER,
    title: 'Buku',
    author: null,
    language: 'id',
    format: 'pdf',
    source: 'catalog',
    catalog_id: CATALOG_ID,
    file_path: `catalog/${CATALOG_ID}.pdf`,
    cover_path: null,
    file_size_bytes: 3,
    total_pages: null,
    created_at: '2026-12-06T00:00:00Z',
    updated_at: '2026-12-06T00:00:00Z',
    deleted_at: null,
    ...over,
  });

  it('cache dulu: tidak mengunduh jika sudah tersedia offline', async () => {
    await cache.put('b1', new Blob(['cache']), 1);
    const blob = await loadBookFile(book({}), { storage, cache, now: () => 2 });
    expect(await blob.text()).toBe('cache');
    expect(storage.calls).toEqual([]);
  });

  it('unduh file katalog dari Storage lalu simpan ke cache', async () => {
    storage.files.set(`catalog/${CATALOG_ID}.pdf`, new Blob(['server']));
    await loadBookFile(book({}), { storage, cache, now: () => 2 });
    expect(cache.map.get('b1')?.cachedAt).toBe(2);
  });

  it('offline tanpa cache → BookFileError offline', async () => {
    storage.failNext = new BookStorageError('offline', 'Failed to fetch');
    await expect(loadBookFile(book({}), { storage, cache, now: () => 2 })).rejects.toMatchObject({
      code: 'offline',
    });
  });

  it('error dari loader adalah BookFileError', () => {
    expect(new BookFileError('offline', 'x')).toBeInstanceOf(Error);
  });
});

describe('readEpubMetadata', () => {
  const epub = (opf: string, extra: Record<string, Uint8Array> = {}) =>
    zipSync({
      mimetype: strToU8('application/epub+zip'),
      'META-INF/container.xml': strToU8(
        `<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
      ),
      'OEBPS/content.opf': strToU8(opf),
      ...extra,
    });

  it('EPUB 3: judul, penulis, bahasa, sampul cover-image', async () => {
    const zip = epub(
      `<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>Laskar Pelangi</dc:title><dc:creator>Andrea Hirata</dc:creator><dc:language>id</dc:language></metadata><manifest><item id="c" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/></manifest></package>`,
      { 'OEBPS/images/cover.jpg': strToU8('JPEGDATA') },
    );
    const meta = readEpubMetadata(zip);
    expect(meta.title).toBe('Laskar Pelangi');
    expect(meta.author).toBe('Andrea Hirata');
    expect(meta.language).toBe('id');
    expect(meta.cover?.type).toBe('image/jpeg');
    expect(await meta.cover?.text()).toBe('JPEGDATA');
  });

  it('EPUB 2: sampul dari <meta name="cover">, path relatif ../', () => {
    const zip = epub(
      `<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>Bumi</dc:title><meta name="cover" content="img"/></metadata><manifest><item id="img" href="../cover.png" media-type="image/png"/></manifest></package>`,
      { 'cover.png': strToU8('PNG') },
    );
    const meta = readEpubMetadata(zip);
    expect(meta.title).toBe('Bumi');
    expect(meta.author).toBeNull();
    expect(meta.cover?.type).toBe('image/png');
  });

  it('bukan EPUB → error', () => {
    expect(() => readEpubMetadata(zipSync({ 'a.txt': strToU8('x') }))).toThrow();
  });
});

describe('util', () => {
  it('titleFromFileName', () => {
    expect(titleFromFileName('atomic_habits-v2.pdf')).toBe('atomic habits v2');
  });
});
