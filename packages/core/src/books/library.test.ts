import { describe, expect, it } from 'vitest';
import { checkBookFile, MAX_BOOK_FILE_BYTES, shelfBooks, type LibraryItem } from './library';

const item = (over: Partial<LibraryItem> & { id: string }): LibraryItem => ({
  title: over.id,
  author: null,
  percent: 0,
  lastReadAt: null,
  finishedAt: null,
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

const books: LibraryItem[] = [
  item({
    id: 'a',
    title: 'Atomic Habits',
    author: 'James Clear',
    percent: 40,
    lastReadAt: '2026-12-05T10:00:00Z',
  }),
  item({
    id: 'b',
    title: 'bumi',
    author: 'Tere Liye',
    percent: 100,
    lastReadAt: '2026-12-04T10:00:00Z',
    finishedAt: '2026-12-04T10:00:00Z',
  }),
  item({
    id: 'c',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    createdAt: '2026-12-06T00:00:00Z',
  }),
  item({
    id: 'd',
    title: 'Deep Work',
    author: 'Cal Newport',
    percent: 12,
    lastReadAt: '2026-12-06T07:00:00Z',
  }),
];

const ids = (list: LibraryItem[]) => list.map((b) => b.id);

describe('shelfBooks', () => {
  it('rak "Sedang Dibaca": sudah dibuka, belum selesai', () => {
    expect(ids(shelfBooks(books, { shelf: 'reading', query: '', sort: 'recent' }))).toEqual([
      'd',
      'a',
    ]);
  });

  it('rak "Selesai"', () => {
    expect(ids(shelfBooks(books, { shelf: 'finished', query: '', sort: 'recent' }))).toEqual(['b']);
  });

  it('"Semua" urut terakhir dibaca; yang belum dibuka memakai waktu ditambahkan', () => {
    expect(ids(shelfBooks(books, { shelf: 'all', query: '', sort: 'recent' }))).toEqual([
      'd',
      'c',
      'a',
      'b',
    ]);
  });

  it('urut judul tanpa peduli huruf besar', () => {
    expect(ids(shelfBooks(books, { shelf: 'all', query: '', sort: 'title' }))).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
  });

  it('urut progres terbesar dulu', () => {
    expect(ids(shelfBooks(books, { shelf: 'all', query: '', sort: 'progress' }))).toEqual([
      'b',
      'a',
      'd',
      'c',
    ]);
  });

  it('cari judul atau penulis, tanpa peduli huruf besar dan spasi tepi', () => {
    expect(ids(shelfBooks(books, { shelf: 'all', query: '  newport ', sort: 'title' }))).toEqual([
      'd',
    ]);
    expect(ids(shelfBooks(books, { shelf: 'all', query: 'CODE', sort: 'title' }))).toEqual(['c']);
  });
});

describe('checkBookFile', () => {
  it('menerima PDF dan EPUB dari ekstensi', () => {
    expect(checkBookFile({ name: 'Buku.PDF', size: 1000 })).toEqual({ ok: true, format: 'pdf' });
    expect(checkBookFile({ name: 'novel.epub', size: 1000 })).toEqual({ ok: true, format: 'epub' });
  });

  it('menolak format lain', () => {
    expect(checkBookFile({ name: 'catatan.docx', size: 1000 })).toEqual({
      ok: false,
      reason: 'format',
    });
  });

  it('batas 100 MB: tepat 100 MB diterima, lebih ditolak', () => {
    expect(checkBookFile({ name: 'a.pdf', size: MAX_BOOK_FILE_BYTES }).ok).toBe(true);
    expect(checkBookFile({ name: 'a.pdf', size: MAX_BOOK_FILE_BYTES + 1 })).toEqual({
      ok: false,
      reason: 'too-large',
    });
  });

  it('menolak file kosong', () => {
    expect(checkBookFile({ name: 'a.pdf', size: 0 })).toEqual({ ok: false, reason: 'empty' });
  });
});
