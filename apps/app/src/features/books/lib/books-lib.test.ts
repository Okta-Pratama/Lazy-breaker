import { newId, type RowOf } from '@lazy-breaker/core';
import { BookStorageError, createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import type { BookFilesPort, CachedBookFile } from '@lazy-breaker/platform';
import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FakeBookStorage } from '@/test/fake-books';
import { addCatalogBook, addUploadedBook, formatFromUrl, type AddBookDeps } from './add-book';
import { BookFileError, loadBookFile } from './book-file';
import { readEpubMetadata } from './epub-metadata';
import { titleFromFileName, type BookMetadata } from './metadata';

const USER = '11111111-1111-4111-8111-111111111111';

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
let cache: MemoryFiles;
let deps: AddBookDeps;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-books-lib-${String(++n)}`);
  await db.open();
  storage = new FakeBookStorage();
  cache = new MemoryFiles();
  let clock = Date.UTC(2026, 11, 6);
  deps = {
    books: createRepository(db, 'books', { now: () => (clock += 1000), newId, userId: () => USER }),
    storage,
    cache,
    extract: () => Promise.resolve({ ...noMeta, title: 'Atomic Habits', totalPages: 320 }),
    userId: USER,
    newId: () => newId(Date.UTC(2026, 11, 6)),
    now: () => 1,
  };
});

afterEach(async () => {
  await db.delete();
});

const pdfFile = (name = 'buku.pdf', body = '%PDF-1.4') =>
  new File([body], name, { type: 'application/pdf' });

describe('addUploadedBook', () => {
  it('unggah file ke {user}/{id}.pdf, lalu buat baris books dengan id yang sama', async () => {
    const result = await addUploadedBook(pdfFile(), deps);
    if (!result.ok) throw new Error(result.reason);
    expect(result.book.file_path).toBe(`${USER}/${result.book.id}.pdf`);
    expect(result.book.title).toBe('Atomic Habits');
    expect(result.book.total_pages).toBe(320);
    expect(storage.files.has(`${USER}/${result.book.id}.pdf`)).toBe(true);
    expect(cache.map.has(result.book.id)).toBe(true);
  });

  it('upload gagal (offline) → tidak ada baris books yatim', async () => {
    storage.failNext = new BookStorageError('offline', 'Failed to fetch');
    expect(await addUploadedBook(pdfFile(), deps)).toEqual({ ok: false, reason: 'offline' });
    expect(await db.rows('books').count()).toBe(0);
  });

  it('server menolak ukuran (batas paket Supabase) → pesan khusus, tanpa baris', async () => {
    storage.failNext = new BookStorageError('too-large', 'Payload too large');
    expect(await addUploadedBook(pdfFile(), deps)).toEqual({
      ok: false,
      reason: 'server-too-large',
    });
    expect(await db.rows('books').count()).toBe(0);
  });

  it('format salah ditolak sebelum mengunggah apa pun', async () => {
    const result = await addUploadedBook(new File(['x'], 'catatan.docx'), deps);
    expect(result).toEqual({ ok: false, reason: 'format' });
    expect(storage.calls).toEqual([]);
  });

  it('metadata gagal dibaca → judul dari nama file', async () => {
    deps.extract = () => Promise.reject(new Error('PDF rusak'));
    const result = await addUploadedBook(pdfFile('deep_work-cal-newport.pdf'), deps);
    expect(result.ok && result.book.title).toBe('deep work cal newport');
  });

  it('sampul diunggah dan disimpan; sampul gagal tidak menggagalkan buku', async () => {
    deps.extract = () =>
      Promise.resolve({ ...noMeta, cover: new Blob(['jpg'], { type: 'image/jpeg' }) });
    const ok = await addUploadedBook(pdfFile(), deps);
    expect(ok.ok && ok.book.cover_path).toBe(ok.ok ? `${USER}/${ok.book.id}.jpg` : '');

    const originalCover = storage.uploadCover.bind(storage);
    storage.uploadCover = () => Promise.reject(new BookStorageError('unknown', 'x'));
    const noCover = await addUploadedBook(pdfFile(), deps);
    expect(noCover.ok && noCover.book.cover_path).toBeNull();
    storage.uploadCover = originalCover;
  });
});

describe('addCatalogBook', () => {
  const entry = {
    id: '0193a3b0-0000-7000-8000-000000000001',
    title: 'Filsafat Teras',
    author: 'Henry Manampiring',
    language: 'id',
    format: 'pdf' as const,
    external_url: 'https://contoh.test/teras.pdf',
    cover_url: null,
    created_by: null,
    created_at: '2026-12-06T00:00:00Z',
    updated_at: '2026-12-06T00:00:00Z',
    deleted_at: null,
  };

  it('membuat buku milik sendiri (source insbook), tidak ganda jika ditambah dua kali', async () => {
    const first = await addCatalogBook(entry, deps.books);
    const second = await addCatalogBook(entry, deps.books);
    expect(first.source).toBe('insbook');
    expect(first.external_url).toBe(entry.external_url);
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
    source: 'upload',
    file_path: `${USER}/b1.pdf`,
    cover_path: null,
    external_url: null,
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

  it('unduh dari Storage lalu simpan ke cache', async () => {
    storage.files.set(`${USER}/b1.pdf`, new Blob(['server']));
    await loadBookFile(book({}), { storage, cache, now: () => 2 });
    expect(cache.map.get('b1')?.cachedAt).toBe(2);
  });

  it('offline tanpa cache → BookFileError offline', async () => {
    storage.failNext = new BookStorageError('offline', 'Failed to fetch');
    await expect(loadBookFile(book({}), { storage, cache, now: () => 2 })).rejects.toMatchObject({
      code: 'offline',
    });
  });

  it('buku tautan diunduh dari URL luar', async () => {
    const urlBook = book({ file_path: null, source: 'link', external_url: 'https://x.test/a.pdf' });
    const fetched: string[] = [];
    const blob = await loadBookFile(urlBook, {
      storage,
      cache,
      now: () => 2,
      fetchUrl: (url) => {
        fetched.push(url);
        return Promise.resolve(new Blob(['luar']));
      },
    });
    expect(fetched).toEqual(['https://x.test/a.pdf']);
    expect(await blob.text()).toBe('luar');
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

  it('formatFromUrl', () => {
    expect(formatFromUrl('https://x.test/buku.epub?dl=1')).toBe('epub');
    expect(formatFromUrl('https://x.test/buku')).toBe('pdf');
  });
});
