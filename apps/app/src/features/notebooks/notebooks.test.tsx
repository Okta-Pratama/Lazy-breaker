import { newId } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { FakeNotebookFiles } from '@lazy-breaker/db/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { copyNotebook, createNotebook, type NotebookInput } from './lib/actions';
import { keepImage, uploadPendingImages } from './lib/images';

const deps = { now: Date.now, newId, userId: () => TEST_USER };
const repos = (db: LazyBreakerDb) => ({
  notebooks: createRepository(db, 'notebooks', deps),
  pages: createRepository(db, 'notebook_pages', deps),
});
const input: NotebookInput = {
  title: 'Basis Data',
  template: 'lecture',
  cover: 'charcoal',
  linked_event_id: null,
  linked_meeting_id: null,
};
const add = (db: LazyBreakerDb, patch: Partial<NotebookInput> = {}) =>
  createNotebook(repos(db), TEST_SPACE, { ...input, ...patch }, 'tes', i18n.t);
const allPages = (db: LazyBreakerDb) => db.rows('notebook_pages').toArray();

describe('buku sendiri', () => {
  it('buat PRD dari tab Buku: terbuka dengan bagian-bagiannya, dan judul halaman tersimpan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus?view=books');
    await user.click(await screen.findByRole('button', { name: 'Tambah' }));
    await user.click(await screen.findByRole('menuitem', { name: /^Buku/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Buku baru' });
    await user.click(within(sheet).getByRole('radio', { name: /^Rencana produk/ }));
    await user.type(within(sheet).getByLabelText('Judul'), 'Aplikasi Kasir');
    await user.click(within(sheet).getByRole('button', { name: 'Buat' }));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/notebooks\/.+/));
    expect(await screen.findByRole('heading', { name: 'Aplikasi Kasir' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Masalah' })).toBeInTheDocument();
    expect(await db.rows('notebooks').toArray()).toMatchObject([
      { title: 'Aplikasi Kasir', template: 'prd', cover: 'sky', space_id: TEST_SPACE },
    ]);

    await user.type(screen.getByRole('textbox', { name: 'Judul halaman 1' }), 'Ringkasan');
    await waitFor(async () => expect((await allPages(db))[0]?.title).toBe('Ringkasan'));
  });

  it('hapus buku bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=books');
    await add(db);
    await user.click(await screen.findByRole('button', { name: 'Opsi untuk Basis Data' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Hapus' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Hapus' }),
    );
    const books = () => within(screen.getByRole('region', { name: 'Buku dan papan tulis' }));
    await waitFor(() => expect(books().queryByRole('link')).toBeNull());
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await books().findByRole('link', { name: /Basis Data/ })).toBeInTheDocument();
  });

  it('Cari menemukan isi halaman dan membuka halamannya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/finance');
    const book = await add(db);
    const page = await repos(db).pages.create({
      space_id: TEST_SPACE,
      notebook_id: book.id,
      chapter: null,
      title: 'Normalisasi',
      position: 9,
      content: { boxes: {} },
      plain_text: 'bentuk normal ketiga',
    });
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('searchbox'), 'normal ketiga');
    expect(await screen.findByRole('link', { name: /Basis Data/ })).toHaveAttribute(
      'href',
      `/notebooks/${book.id}?page=${page.id}`,
    );
  });

  it('muncul di Terakhir dibuka (Hari Ini) dan di profil', async () => {
    const { db, router } = await renderApp('/');
    const book = await add(db);
    const next = await screen.findByRole('region', { name: 'Terakhir dibuka' });
    expect(within(next).getByRole('link', { name: 'Basis Data' })).toHaveAttribute(
      'href',
      `/notebooks/${book.id}`,
    );
    await router.navigate('/profile');
    const mine = await screen.findByRole('region', { name: 'Buku saya' });
    expect(within(mine).getByRole('link', { name: /Basis Data/ })).toHaveTextContent('1 halaman');
  });

  it('salinan untuk tim membawa tulisan dan gambar, tanpa papan tulis dan tautan jadwal', async () => {
    const { db } = await renderApp('/finance');
    const files = new FakeNotebookFiles();
    const book = await add(db, { linked_event_id: newId(Date.now()) });
    const path = await keepImage(db, book, new Blob(['gambar']));
    const [page] = await allPages(db);
    if (!page) throw new Error('halaman pertama tidak ada');
    const at = { v: { tes: 1 }, x: 54, y: 96, w: 100, h: 80 };
    const boxes = {
      a: { ...at, id: 'a', kind: 'image', path },
      b: { ...at, id: 'b', kind: 'board', whiteboardId: 'x', frameId: null },
      c: { ...at, id: 'c', kind: 'text', text: 'halo', doc: { type: 'doc' } },
    };
    await repos(db).pages.update(page.id, { content: { boxes }, plain_text: 'halo' });

    const team = newId(Date.now());
    const copy = await copyNotebook({ db, files, ...repos(db) }, book, team);
    expect(copy).toMatchObject({ space_id: team, linked_event_id: null });
    const copied = (await allPages(db)).find((p) => p.notebook_id === copy.id);
    expect(Object.keys(copied?.content.boxes ?? {}).sort()).toEqual(['a', 'c']);
    const copiedPath = copied?.content.boxes.a?.path;
    expect(copiedPath).toMatch(new RegExp(`^${team}/${copy.id}/`));
    expect(await db.notebook_files.get(String(copiedPath))).toMatchObject({ pending: 1 });
  });

  it('gambar baru dikirim setelah bukunya sampai di server', async () => {
    const { db } = await renderApp('/finance');
    const files = new FakeNotebookFiles();
    const book = await add(db);
    const path = await keepImage(db, book, new Blob(['gambar']));
    await uploadPendingImages(db, files);
    expect(files.files.has(path)).toBe(false);
    await db.outbox.clear();
    await uploadPendingImages(db, files);
    expect(files.files.has(path)).toBe(true);
    expect((await db.notebook_files.get(path))?.pending).toBe(0);
  });
});
