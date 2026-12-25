import { newId } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookSession, PAGE_LIMIT, restorePages, type PageRow } from './book-session';
import { pageRescue } from './page-rescue';

const USER = '00000000-0000-4000-8000-000000000001';
const SPACE = '00000000-0000-4000-8000-0000000000a1';
const BOOK = '00000000-0000-4000-8000-0000000000b1';
let count = 0;
let clock = 0;

async function open(device = 'hp') {
  const db = new LazyBreakerDb(`book-session-${String(++count)}`);
  const repo = createRepository(db, 'notebook_pages', { now: Date.now, newId, userId: () => USER });
  const page = await repo.create({
    space_id: SPACE,
    notebook_id: BOOK,
    chapter: null,
    title: null,
    position: 1,
    content: { boxes: {} },
    plain_text: '',
  });
  const rescue = pageRescue(USER);
  const session = new BookSession(db, repo, device, () => clock, rescue);
  session.receive([page]);
  const stored = async () => (await db.rows('notebook_pages').get(page.id)) as PageRow;
  return { db, repo, page: page.id, session, stored, rescue };
}
const text = (id: string, value: string) => ({ id, kind: 'text', x: 1, y: 1, w: 10, text: value });

beforeEach(() => {
  clock = 0;
  localStorage.clear();
});

describe('BookSession', () => {
  it('menyimpan tulisan dan teks untuk Cari ke perangkat', async () => {
    const { session, page, stored } = await open();
    session.change([{ pageId: page, id: 'a', box: text('a', 'halo') }]);
    expect(session.status()).toBe('saving');
    await session.flush();
    expect(session.status()).toBe('saved');
    expect(await stored()).toMatchObject({ plain_text: 'halo' });
    expect((await stored()).content.boxes.a?.v).toEqual({ hp: 1 });
  });

  it('mengetik terus menjadi satu langkah; setelah jeda menjadi langkah baru', async () => {
    const { session, page } = await open();
    const type = (value: string, at: number) => {
      clock = at;
      session.change([{ pageId: page, id: 'a', box: text('a', value) }], 'ketik:a');
    };
    type('h', 0);
    type('ha', 300);
    type('halo', 600);
    type('halo dunia', 5000);
    session.undo();
    expect(session.boxes(page).a?.text).toBe('halo');
    session.undo();
    expect(session.boxes(page).a?.deleted).toBe(true);
    expect(session.canUndo()).toBe(false);
    session.redo();
    session.redo();
    expect(session.boxes(page).a?.text).toBe('halo dunia');
  });

  it('tulisan perangkat lain masuk tanpa menghapus yang sedang diketik', async () => {
    const { session, page, stored, repo } = await open();
    session.change([{ pageId: page, id: 'a', box: text('a', 'punyaku') }]);
    const mine = session.boxes(page).a;
    await repo.update(page, {
      content: { boxes: { b: { ...text('b', 'temanku'), v: { pc: 1 } } } },
    });
    session.receive([await stored()]);
    expect(session.boxes(page).a).toBe(mine);
    await session.flush();
    expect(Object.keys((await stored()).content.boxes).sort()).toEqual(['a', 'b']);
  });

  it('judul dan isi yang disimpan bersamaan tidak saling menimpa', async () => {
    const { session, page, stored } = await open();
    session.change([{ pageId: page, id: 'a', box: text('a', 'isi') }]);
    session.patch(page, { title: 'Judul' });
    await Promise.all([session.flush(), session.flush()]);
    expect(await stored()).toMatchObject({ title: 'Judul', plain_text: 'isi' });
  });

  it('menolak isi yang melewati batas halaman, tetapi tetap boleh mengurangi', async () => {
    const { session, page } = await open();
    expect(
      session.change([{ pageId: page, id: 'a', box: text('a', 'x'.repeat(PAGE_LIMIT)) }]),
    ).toBe(false);
    expect(session.boxes(page).a).toBeUndefined();
    expect(session.change([{ pageId: page, id: 'a', box: text('a', 'x') }])).toBe(true);
  });
});

describe('aplikasi ditutup sebelum tulisannya tersimpan', () => {
  it('dicatat saat itu juga, lalu digabung saat aplikasinya dibuka lagi', async () => {
    const { db, repo, session, page, stored, rescue } = await open();
    session.change([{ pageId: page, id: 'a', box: text('a', 'Kalimat pertama.') }]);
    await session.flush();
    session.change([{ pageId: page, id: 'a', box: text('a', 'Kalimat pertama. Kedua.') }]);
    session.patch(page, { title: 'Bab 1' });
    // Halamannya mati di sini: penyimpanan yang sudah dimulai tidak sempat selesai.
    const alive = vi.spyOn(repo, 'update').mockImplementation(() => new Promise(() => undefined));
    session.keep();
    alive.mockRestore();
    expect((await stored()).plain_text).toBe('Kalimat pertama.');

    await restorePages(db, repo, rescue);
    expect(await stored()).toMatchObject({ title: 'Bab 1', plain_text: 'Kalimat pertama. Kedua.' });
    expect(rescue.ids()).toEqual([]);
  });

  it('yang sedang disimpan ikut dicatat', async () => {
    const { repo, session, page, rescue } = await open();
    const update = vi.spyOn(repo, 'update').mockImplementation(() => new Promise(() => undefined));
    session.change([{ pageId: page, id: 'a', box: text('a', 'halo') }]);
    void session.flush();
    await vi.waitFor(() => expect(update).toHaveBeenCalled());
    session.keep();
    expect(rescue.read(page)?.boxes.a?.text).toBe('halo');
  });

  it('hanya ditinggalkan sebentar: catatannya dihapus begitu tersimpan', async () => {
    const { session, page, rescue, stored } = await open();
    session.change([{ pageId: page, id: 'a', box: text('a', 'halo') }]);
    session.keep();
    expect(rescue.ids()).toEqual([page]);
    await session.flush();
    expect(rescue.ids()).toEqual([]);
    expect((await stored()).plain_text).toBe('halo');
  });

  it('halaman yang sudah dihapus tidak hidup lagi, tulisan dari perangkat lain tetap ada', async () => {
    const { db, repo, page, rescue, stored } = await open();
    await repo.update(page, {
      content: { boxes: { b: { ...text('b', 'laptop'), v: { pc: 1 } } } },
    });
    rescue.write(page, { boxes: { a: { ...text('a', 'hp'), v: { hp: 1 } } }, patch: {} });
    await restorePages(db, repo, rescue);
    expect(Object.keys((await stored()).content.boxes).sort()).toEqual(['a', 'b']);

    await repo.softDelete(page);
    rescue.write(page, { boxes: { a: { ...text('a', 'baru'), v: { hp: 2 } } }, patch: {} });
    await restorePages(db, repo, rescue);
    expect((await stored()).deleted_at).not.toBeNull();
    expect(rescue.ids()).toEqual([]);
  });
});
