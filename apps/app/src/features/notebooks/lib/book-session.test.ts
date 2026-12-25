import { newId } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import { beforeEach, describe, expect, it } from 'vitest';
import { BookSession, PAGE_LIMIT, type PageRow } from './book-session';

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
  const session = new BookSession(db, repo, device, () => clock);
  session.receive([page]);
  const stored = async () => (await db.rows('notebook_pages').get(page.id)) as PageRow;
  return { db, repo, page: page.id, session, stored };
}
const text = (id: string, value: string) => ({ id, kind: 'text', x: 1, y: 1, w: 10, text: value });

beforeEach(() => {
  clock = 0;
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
