import type { RowOf } from '@lazy-breaker/core';
import { BookStorageError } from '@lazy-breaker/db';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

// pdf.js tidak jalan di jsdom: metadata file diganti hasil tetap.
vi.mock('./lib/metadata', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  extractMetadata: vi.fn(() =>
    Promise.resolve({
      title: 'Atomic Habits',
      author: 'James Clear',
      language: 'en',
      totalPages: 320,
      cover: null,
    }),
  ),
}));

// Rute buku dimuat lazy; transform pertama di vitest bisa lebih dari 1 detik.
configure({ asyncUtilTimeout: 4000 });

const TS = '2026-12-01T00:00:00.000Z';

function bookRow(overrides: Partial<RowOf<'books'>> = {}): RowOf<'books'> {
  return {
    id: crypto.randomUUID(),
    user_id: TEST_USER,
    title: 'Filosofi Teras',
    author: 'Henry Manampiring',
    language: 'id',
    format: 'pdf',
    source: 'upload',
    file_path: null,
    cover_path: null,
    external_url: null,
    file_size_bytes: 2048,
    total_pages: 100,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    ...overrides,
  };
}

/** Header dan EmptyState sama-sama punya tombol "Tambah buku"; yang pertama = header. */
async function openAddSheet() {
  const [button] = await screen.findAllByRole('button', { name: 'Tambah buku' });
  if (!button) throw new Error('Tombol "Tambah buku" tidak ada');
  await userEvent.click(button);
}

function progressRow(bookId: string, percent: number): RowOf<'reading_progress'> {
  return {
    id: crypto.randomUUID(),
    user_id: TEST_USER,
    book_id: bookId,
    device_id: null,
    location: 'page:40',
    percent,
    last_read_at: '2026-12-05T10:00:00.000Z',
    finished_at: null,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  };
}

describe('Buku › Perpustakaan', () => {
  it('pustaka kosong mengajak menambah buku', async () => {
    await renderApp('/books');
    expect(await screen.findByText('Perpustakaanmu masih kosong')).toBeInTheDocument();
  });

  it('menampilkan buku, kartu "Lanjutkan membaca", dan pencarian', async () => {
    const { db } = await renderApp('/books');
    const reading = bookRow();
    const other = bookRow({ title: 'Sapiens', author: 'Yuval Noah Harari' });
    await db.rows('books').bulkPut([reading, other]);
    await db.rows('reading_progress').put(progressRow(reading.id, 40));

    const continueCard = await screen.findByRole('region', { name: 'Lanjutkan membaca' });
    expect(continueCard).toHaveTextContent('Filosofi Teras');
    expect(within(continueCard).getByRole('link', { name: 'Lanjutkan' })).toHaveAttribute(
      'href',
      `/books/${reading.id}/read`,
    );
    expect(screen.getByRole('link', { name: /Sapiens/ })).toHaveAttribute(
      'href',
      `/books/${other.id}`,
    );

    await userEvent.type(screen.getByRole('searchbox', { name: 'Cari buku' }), 'sapi');
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: /Filosofi Teras.*Henry/ })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: /Sapiens/ })).toBeInTheDocument();
  });

  it('mengunggah PDF: file ke Storage, buku tersimpan, lalu membuka detailnya', async () => {
    const { db, books, router } = await renderApp('/books');
    await openAddSheet();
    const input = await screen.findByLabelText('File PDF atau EPUB');
    await userEvent.upload(
      input,
      new File(['%PDF-1.4 isi'], 'atomic.pdf', { type: 'application/pdf' }),
    );

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/books\/[0-9a-f-]+$/));
    const id = router.state.location.pathname.split('/').at(-1) ?? '';
    const saved = await db.rows('books').get(id);
    expect(saved).toMatchObject({
      title: 'Atomic Habits',
      author: 'James Clear',
      format: 'pdf',
      source: 'upload',
      total_pages: 320,
      file_path: `${TEST_USER}/${id}.pdf`,
    });
    expect(books.storage.files.has(`${TEST_USER}/${id}.pdf`)).toBe(true);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Atomic Habits' }),
    ).toBeInTheDocument();
  });

  it('unggah saat offline: pesan jelas dan tidak ada buku setengah jadi', async () => {
    const { db, books } = await renderApp('/books');
    books.storage.failNext = new BookStorageError('offline', 'Failed to fetch');
    await openAddSheet();
    await userEvent.upload(
      await screen.findByLabelText('File PDF atau EPUB'),
      new File(['%PDF-1.4'], 'buku.pdf', { type: 'application/pdf' }),
    );
    expect(await screen.findByText(/Tidak ada internet/)).toBeInTheDocument();
    expect(await db.rows('books').count()).toBe(0);
  });

  it('tab Catatan mengelompokkan catatan per buku dengan tautan ke halamannya', async () => {
    const { db } = await renderApp('/books?view=note');
    const book = bookRow();
    await db.rows('books').put(book);
    await db.rows('book_annotations').put({
      id: crypto.randomUUID(),
      user_id: TEST_USER,
      book_id: book.id,
      kind: 'note',
      location: 'page:12',
      excerpt: null,
      note: 'Dikotomi kendali',
      color: null,
      created_at: TS,
      updated_at: TS,
      deleted_at: null,
    });
    expect(await screen.findByText('Dikotomi kendali')).toBeInTheDocument();
    expect(screen.getByText('Filosofi Teras')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Dikotomi kendali/ })).toHaveAttribute(
      'href',
      `/books/${book.id}/read?page=12`,
    );
  });
});

describe('Buku › Detail', () => {
  it('menandai selesai lalu belum selesai', async () => {
    const book = bookRow();
    const { db } = await renderApp(`/books/${book.id}`);
    await db.rows('books').put(book);

    await userEvent.click(await screen.findByRole('button', { name: 'Tandai selesai' }));
    await waitFor(async () => {
      const [progress] = await db.rows('reading_progress').toArray();
      expect(progress?.finished_at).not.toBeNull();
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Tandai belum selesai' }));
    await waitFor(async () => {
      const [progress] = await db.rows('reading_progress').toArray();
      expect(progress?.finished_at).toBeNull();
    });
  });

  it('menghapus buku setelah konfirmasi dan kembali ke perpustakaan', async () => {
    const book = bookRow();
    const { db, router } = await renderApp(`/books/${book.id}`);
    await db.rows('books').put(book);

    await userEvent.click(await screen.findByRole('button', { name: 'Hapus buku' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText('Hapus “Filosofi Teras”?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ya, hapus' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/books'));
    expect((await db.rows('books').get(book.id))?.deleted_at).not.toBeNull();
  });
});

describe('Buku › Reader', () => {
  it('file hilang di server: pesan dan tombol coba lagi', async () => {
    const book = bookRow({ file_path: `${TEST_USER}/hilang.pdf` });
    const { db, books } = await renderApp(`/books/${book.id}/read`);
    await db.rows('books').put(book);

    expect(await screen.findByText('File buku tidak ditemukan di server.')).toBeInTheDocument();
    books.storage.files.set(`${TEST_USER}/hilang.pdf`, new Blob(['x']));
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() =>
      expect(books.storage.calls.filter((c) => c.startsWith('downloadBook'))).toHaveLength(2),
    );
  });

  it('buku EPUB menampilkan penanda "segera hadir"', async () => {
    const book = bookRow({ format: 'epub', file_path: `${TEST_USER}/novel.epub` });
    const { db, books } = await renderApp(`/books/${book.id}/read`);
    books.storage.files.set(`${TEST_USER}/novel.epub`, new Blob(['PK']));
    await db.rows('books').put(book);
    expect(await screen.findByText('Pembaca EPUB segera hadir')).toBeInTheDocument();
  });
});

describe('Buku › Kelola katalog', () => {
  it('bukan admin: halaman ditolak', async () => {
    await renderApp('/books/catalog');
    expect(await screen.findByText('Halaman ini hanya untuk admin katalog.')).toBeInTheDocument();
  });

  it('admin menambah entri katalog', async () => {
    const { books } = await renderApp('/books/catalog', {
      setupBooks: ({ catalog }) => {
        catalog.admin = true;
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Tambah ke katalog' }));
    await userEvent.type(screen.getByLabelText('Judul'), 'Max Havelaar');
    await userEvent.type(screen.getByLabelText(/Tautan/), 'https://example.org/max-havelaar.pdf');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(books.catalog.rows).toHaveLength(1));
    expect(books.catalog.rows[0]).toMatchObject({
      title: 'Max Havelaar',
      format: 'pdf',
      external_url: 'https://example.org/max-havelaar.pdf',
    });
  });
});
