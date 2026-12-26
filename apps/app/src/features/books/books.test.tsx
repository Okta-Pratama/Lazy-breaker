import {
  readerSettingsSchema,
  type BookCatalogRow,
  type ReaderSettings,
  type RowOf,
} from '@lazy-breaker/core';
import { BookStorageError } from '@lazy-breaker/db';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';
import { ReaderSettingsPanel } from './components/ReaderSettingsPanel';
import { forgetAdminConfirmation } from './lib/admin-confirm';
import { withAppTheme } from './lib/epub-style';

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

// foliate-js butuh layout browser sungguhan (ResizeObserver, iframe, kolom CSS); di jsdom
// cukup dipastikan ReaderLoader memilih reader EPUB dengan posisi awal yang benar.
vi.mock('./components/EpubReader', () => ({
  default: ({ startLocation }: { startLocation: string | null }) => (
    <div data-testid="epub-reader">{startLocation ?? 'awal buku'}</div>
  ),
}));

const TS = '2026-12-01T00:00:00.000Z';
const CATALOG_ID = '0193a3b0-0000-7000-8000-0000000000c1';
const SECOND_CATALOG_ID = '0193a3b0-0000-7000-8000-0000000000c2';
const ADMIN_EMAIL = 'okta@test.local';
const ADMIN_PASSWORD = 'rahasia-admin';

beforeEach(() => {
  forgetAdminConfirmation();
});

function catalogRow(overrides: Partial<BookCatalogRow> = {}): BookCatalogRow {
  const id = overrides.id ?? CATALOG_ID;
  return {
    id,
    title: 'Filosofi Teras',
    author: 'Henry Manampiring',
    language: 'id',
    format: 'pdf',
    file_path: `catalog/${id}.pdf`,
    cover_path: null,
    file_size_bytes: 2048,
    total_pages: 100,
    created_by: null,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    ...overrides,
  };
}

/**
 * TEST_USER sebagai admin katalog. Seperti server, katalog baru menerima perubahan setelah
 * password admin benar dimasukkan (masuk ulang lewat auth).
 */
async function renderAsAdmin(path = '/books') {
  const app = await renderApp(path, {
    setupBooks: ({ catalog }) => {
      catalog.admin = true;
    },
  });
  app.auth.users.set(ADMIN_EMAIL, { id: TEST_USER, password: ADMIN_PASSWORD, confirmed: true });
  const signIn = app.auth.signIn.bind(app.auth);
  app.auth.signIn = async (email, password) => {
    const result = await signIn(email, password);
    if (result.ok) app.books.catalog.confirmed = true;
    return result;
  };
  return app;
}

function bookRow(overrides: Partial<RowOf<'books'>> = {}): RowOf<'books'> {
  return {
    id: crypto.randomUUID(),
    user_id: TEST_USER,
    title: 'Filosofi Teras',
    author: 'Henry Manampiring',
    language: 'id',
    format: 'pdf',
    source: 'catalog',
    catalog_id: CATALOG_ID,
    file_path: `catalog/${CATALOG_ID}.pdf`,
    cover_path: null,
    file_size_bytes: 2048,
    total_pages: 100,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    ...overrides,
  };
}

/** Kelola katalog hanya muncul untuk admin (About #66). */
async function openCatalogSheet() {
  await userEvent.click(await screen.findByRole('button', { name: 'Kelola katalog' }));
}

/** Pustaka = katalog: buku yang ditaruh langsung di Dexie juga harus ada di katalog. */
function catalogFor(rows: RowOf<'books'>[]): BookCatalogRow[] {
  return rows.map((b) =>
    catalogRow({ id: b.catalog_id, title: b.title, author: b.author, file_path: b.file_path }),
  );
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
  it('katalog kosong: pembaca tidak punya tombol tambah atau kelola', async () => {
    await renderApp('/books');
    expect(
      await screen.findByText('Belum ada bacaan. Yang ditambahkan admin akan muncul di sini.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Tambah buku|Kelola katalog|Unggah buku/ }),
    ).toBeNull();
  });

  it('yang sedang dibaca di atas, sisanya daftar, dan pencarian saat bukunya banyak', async () => {
    const more = Array.from({ length: 5 }, (_, i) => {
      const catalogId = `0193a3b0-0000-7000-8000-0000000001a${String(i)}`;
      return bookRow({
        id: `0193a3b0-0000-7000-8000-0000000002b${String(i)}`,
        title: `Seri ${String(i + 1)}`,
        catalog_id: catalogId,
        file_path: `catalog/${catalogId}.pdf`,
      });
    });
    const reading = bookRow();
    const other = bookRow({
      title: 'Sapiens',
      author: 'Yuval Noah Harari',
      catalog_id: SECOND_CATALOG_ID,
      file_path: `catalog/${SECOND_CATALOG_ID}.pdf`,
    });
    const { db } = await renderApp('/books', {
      setupBooks: ({ catalog }) => {
        catalog.rows = catalogFor([reading, other, ...more]);
      },
    });
    await db.rows('books').bulkPut([reading, other]);
    await db.rows('reading_progress').put(progressRow(reading.id, 40));

    const continueCard = await screen.findByRole('region', { name: 'Sedang dibaca' });
    expect(continueCard).toHaveTextContent('Filosofi Teras');
    expect(within(continueCard).getByRole('link', { name: 'Lanjutkan membaca' })).toHaveAttribute(
      'href',
      `/books/${reading.id}/read`,
    );
    expect(screen.getByRole('link', { name: /Sapiens/ })).toHaveAttribute(
      'href',
      `/books/${other.id}`,
    );

    // Dua buku tidak perlu dicari.
    expect(screen.queryByRole('searchbox')).toBeNull();
    await db.rows('books').bulkPut(more);
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Cari buku' }), 'sapi');
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: /Filosofi Teras.*Henry/ })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: /Sapiens/ })).toBeInTheDocument();
  });

  it('pembaca langsung melihat buku katalog; detail terbuka tanpa menambah apa pun', async () => {
    const { db, router } = await renderApp('/books', {
      setupBooks: ({ catalog }) => {
        catalog.rows = [catalogRow()];
      },
    });
    await userEvent.click(await screen.findByRole('link', { name: /Filosofi Teras/ }));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/books\/[0-9a-f-]+$/));
    const id = router.state.location.pathname.split('/').at(-1) ?? '';
    expect(await db.rows('books').get(id)).toMatchObject({
      source: 'catalog',
      catalog_id: CATALOG_ID,
      file_path: `catalog/${CATALOG_ID}.pdf`,
      total_pages: 100,
    });
    expect(screen.queryByRole('button', { name: 'Hapus buku' })).toBeNull();
  });

  it('admin mengunggah buku: password diminta dulu, lalu buku masuk katalog', async () => {
    const { books } = await renderAsAdmin();
    await openCatalogSheet();
    await userEvent.upload(
      await screen.findByLabelText('Unggah buku ke katalog'),
      new File(['%PDF-1.4 isi'], 'atomic.pdf', { type: 'application/pdf' }),
    );

    // Belum ada yang terunggah sebelum password dimasukkan.
    const password = await screen.findByLabelText('Password');
    expect(books.storage.calls).toEqual([]);
    await userEvent.type(password, 'salah');
    await userEvent.click(screen.getByRole('button', { name: 'Lanjutkan' }));
    expect(await screen.findByText('Password salah.')).toBeInTheDocument();
    expect(books.catalog.rows).toHaveLength(0);

    await userEvent.clear(password);
    await userEvent.type(password, ADMIN_PASSWORD);
    await userEvent.click(screen.getByRole('button', { name: 'Lanjutkan' }));
    expect(await screen.findByText('“Atomic Habits” ditambahkan ke katalog.')).toBeInTheDocument();
    const [entry] = books.catalog.rows;
    expect(entry).toMatchObject({ title: 'Atomic Habits', format: 'pdf', total_pages: 320 });
    expect(books.storage.files.has(`catalog/${entry?.id ?? ''}.pdf`)).toBe(true);
    // Dalam 15 menit tidak ditanya lagi.
    await userEvent.upload(
      screen.getByLabelText('Unggah buku ke katalog'),
      new File(['%PDF-1.4 dua'], 'dua.pdf', { type: 'application/pdf' }),
    );
    await waitFor(() => expect(books.catalog.rows).toHaveLength(2));
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();

    // Buku baru langsung muncul di pustaka setelah sheet ditutup (pustaka = katalog).
    await userEvent.keyboard('{Escape}');
    expect(await screen.findAllByRole('link', { name: /Atomic Habits/ })).not.toHaveLength(0);
  });

  it('admin mengubah judul dan menghapus buku katalog', async () => {
    const { books } = await renderAsAdmin();
    books.catalog.rows = [catalogRow()];
    await openCatalogSheet();
    await userEvent.click(await screen.findByRole('button', { name: 'Ubah “Filosofi Teras”' }));
    const title = screen.getByLabelText('Judul');
    await userEvent.clear(title);
    await userEvent.type(title, 'Filosofi Teras (Edisi Baru)');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await userEvent.type(await screen.findByLabelText('Password'), ADMIN_PASSWORD);
    await userEvent.click(screen.getByRole('button', { name: 'Lanjutkan' }));
    await waitFor(() => expect(books.catalog.rows[0]?.title).toBe('Filosofi Teras (Edisi Baru)'));

    await userEvent.click(
      await screen.findByRole('button', { name: 'Hapus “Filosofi Teras (Edisi Baru)”' }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Ya, hapus' }));
    await waitFor(() => expect(books.catalog.rows[0]?.deleted_at).not.toBeNull());
    expect(await screen.findByText(/Katalog masih kosong/)).toBeInTheDocument();
  });

  it('unggah admin saat offline: pesan jelas dan tidak ada entri katalog', async () => {
    const { books } = await renderAsAdmin();
    books.catalog.confirmed = true;
    books.storage.failNext = new BookStorageError('offline', 'Failed to fetch');
    await openCatalogSheet();
    await userEvent.upload(
      await screen.findByLabelText('Unggah buku ke katalog'),
      new File(['%PDF-1.4'], 'buku.pdf', { type: 'application/pdf' }),
    );
    await userEvent.type(await screen.findByLabelText('Password'), ADMIN_PASSWORD);
    await userEvent.click(screen.getByRole('button', { name: 'Lanjutkan' }));
    expect(await screen.findByText(/Tidak ada internet/)).toBeInTheDocument();
    expect(books.catalog.rows).toHaveLength(0);
  });

  it('sampul yang gagal dimuat (URL kedaluwarsa) meminta URL baru sekali, bukan placeholder selamanya', async () => {
    let issued = 0;
    const { container } = await renderApp('/books', {
      setupBooks: ({ storage, catalog }) => {
        catalog.rows = [catalogRow({ cover_path: 'catalog/sampul.jpg' })];
        // Seperti Supabase: setiap URL bertanda tangan berbeda.
        storage.coverUrl = (path) =>
          Promise.resolve(`https://storage.test/${path}?t=${String(++issued)}`);
      },
    });
    await waitFor(() => expect(container.querySelector('img[src*="sampul.jpg"]')).not.toBeNull());
    const first = container.querySelector<HTMLImageElement>('img[src*="sampul.jpg"]');
    expect(first?.src).toContain('t=1');

    fireEvent.error(first as HTMLImageElement);

    await waitFor(() =>
      expect(container.querySelector('img[src*="sampul.jpg"]')?.getAttribute('src')).toContain(
        't=2',
      ),
    );
    // Gagal lagi → kotak warna dengan judul, tanpa meminta URL terus-menerus.
    fireEvent.error(container.querySelector('img[src*="sampul.jpg"]') as HTMLImageElement);
    await waitFor(() => expect(container.querySelector('img[src*="sampul.jpg"]')).toBeNull());
    expect(issued).toBe(2);
  });

  it('alamat lama catatan membuka halamannya sendiri, dikelompokkan per buku', async () => {
    const book = bookRow();
    const { db, router } = await renderApp('/books?view=note', {
      setupBooks: ({ catalog }) => {
        catalog.rows = catalogFor([book]);
      },
    });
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
    expect(router.state.location.pathname).toBe('/books/notes');
    expect(screen.getByText('Filosofi Teras')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Dikotomi kendali/ })).toHaveAttribute(
      'href',
      `/books/${book.id}/read?page=12`,
    );

    // Kembali ke tab Buku; dari sana halaman catatan ditawarkan karena isinya ada.
    await userEvent.click(screen.getByRole('link', { name: 'Kembali' }));
    const section = await screen.findByRole('region', { name: 'Bacaan' });
    expect(await within(section).findByRole('link', { name: 'Catatan' })).toHaveAttribute(
      'href',
      '/books/notes',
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

  it('unduh ke perangkat: file utuh tersimpan dan buku tersedia offline', async () => {
    const book = bookRow();
    const { db, books } = await renderApp(`/books/${book.id}`);
    books.storage.files.set(
      book.file_path,
      new Blob(['%PDF-1.4 isi'], { type: 'application/pdf' }),
    );
    await db.rows('books').put(book);

    expect(await screen.findByText('Belum tersimpan di perangkat ini')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hapus buku' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Unduh' }));
    expect(await screen.findByText('Sudah tersimpan di perangkat ini')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hapus dari perangkat' })).toBeInTheDocument();
  });
});

describe('Buku › Reader', () => {
  it('file hilang di server: pesan dan tombol coba lagi', async () => {
    const book = bookRow({ file_path: 'catalog/hilang.pdf' });
    const { db, books } = await renderApp(`/books/${book.id}/read`);
    await db.rows('books').put(book);

    expect(await screen.findByText('File buku tidak ditemukan di server.')).toBeInTheDocument();
    books.storage.files.set('catalog/hilang.pdf', new Blob(['x']));
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() =>
      expect(books.storage.calls.filter((c) => c.startsWith('downloadBook'))).toHaveLength(2),
    );
  });

  it('buku EPUB dibuka di reader EPUB dari posisi ?loc= (tautan catatan)', async () => {
    const book = bookRow({ format: 'epub', file_path: 'catalog/novel.epub' });
    const cfi = 'epubcfi(/6/4!/4/2/1:0)';
    const { db, books } = await renderApp(`/books/${book.id}/read?loc=${encodeURIComponent(cfi)}`);
    books.storage.files.set('catalog/novel.epub', new Blob(['PK']));
    await db.rows('books').put(book);
    expect(await screen.findByTestId('epub-reader')).toHaveTextContent(cfi);
  });

  it('buku EPUB tanpa progres dibuka dari awal isi buku', async () => {
    const book = bookRow({ format: 'epub', file_path: 'catalog/novel.epub' });
    const { db, books } = await renderApp(`/books/${book.id}/read`);
    books.storage.files.set('catalog/novel.epub', new Blob(['PK']));
    await db.rows('books').put(book);
    expect(await screen.findByTestId('epub-reader')).toHaveTextContent('awal buku');
  });
});

describe('Buku › Pengaturan baca', () => {
  /**
   * Panel tidak dirender ulang di sini (props tetap), persis seperti klik cepat sebelum Dexie
   * selesai menulis; `saved` meniru nilai yang tersimpan setelah setiap pengubah dijalankan.
   */
  function renderPanel(initial: Partial<ReaderSettings> = {}, fixedLayout = false) {
    const saved: ReaderSettings = { ...readerSettingsSchema.parse({}), ...initial };
    const settings = withAppTheme(saved, false);
    const state = { saved };
    const onChange = vi.fn((update: (current: ReaderSettings) => ReaderSettings) => {
      state.saved = update(state.saved);
    });
    render(
      <ReaderSettingsPanel
        open
        onOpenChange={() => undefined}
        settings={settings}
        onChange={onChange}
        fixedLayout={fixedLayout}
      />,
    );
    return state;
  }

  it('mengubah tema, ukuran huruf, dan mode baca tanpa saling menimpa', async () => {
    const state = renderPanel();
    await userEvent.click(screen.getByRole('radio', { name: 'Gelap' }));
    await userEvent.click(screen.getByRole('button', { name: 'Perbesar huruf' }));
    await userEvent.click(screen.getByRole('button', { name: 'Perbesar huruf' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Gulir' }));
    expect(state.saved).toMatchObject({ theme: 'dark', fontSize: 120, flow: 'scrolled' });
  });

  it('ukuran huruf berhenti di batas maksimum', () => {
    renderPanel({ fontSize: 200 });
    expect(screen.getByRole('button', { name: 'Perbesar huruf' })).toBeDisabled();
    expect(screen.getByText('200%')).toBeInTheDocument();
  });

  it('buku tata letak tetap hanya bisa mengganti tema', () => {
    renderPanel({}, true);
    expect(screen.getByRole('radio', { name: 'Sepia' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Perbesar huruf' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Gulir' })).not.toBeInTheDocument();
  });
});
