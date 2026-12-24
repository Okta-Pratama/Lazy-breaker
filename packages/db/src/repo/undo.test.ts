import { newId } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { createRepository } from './repository';
import { runUndoable } from './undo';

const A = '11111111-1111-4111-8111-111111111111';
const SPACE = '33333333-3333-4333-8333-333333333333';
let clock = Date.UTC(2026, 11, 1, 8, 0, 0);
const now = () => (clock += 1000);
const deps = { now, newId, userId: () => A };
let db: LazyBreakerDb;
let n = 0;

const board = (title: string) => ({
  title,
  description: null,
  color: null,
  position: 0,
  is_archived: false,
  space_id: SPACE,
});

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-undo-${String(++n)}`);
  await db.open();
});
afterEach(async () => {
  await db.delete();
});

describe('runUndoable', () => {
  it('mengembalikan baris yang dihapus dan diubah, menghapus yang baru dibuat', async () => {
    const boards = createRepository(db, 'boards', deps);
    const removed = await boards.create(board('Dihapus'));
    const edited = await boards.create(board('Asli'));
    const untouched = await boards.create(board('Tetap'));
    let addedId = '';
    const undo = await runUndoable(db, ['boards'], now, async () => {
      await boards.softDelete(removed.id);
      await boards.update(edited.id, { title: 'Berubah' });
      addedId = (await boards.create(board('Baru'))).id;
    });
    expect(await boards.get(removed.id)).toBeUndefined();

    await undo();
    expect((await boards.get(removed.id))?.title).toBe('Dihapus');
    expect((await boards.get(edited.id))?.title).toBe('Asli');
    expect(await boards.get(addedId)).toBeUndefined();
    expect(await boards.get(untouched.id)).toEqual(untouched);
  });

  it('pembatalan ikut dikirim: waktu ubah lebih baru dan antre di outbox', async () => {
    const boards = createRepository(db, 'boards', deps);
    const row = await boards.create(board('Kuliah'));
    const undo = await runUndoable(db, ['boards'], now, () => boards.softDelete(row.id));
    const deletedAt = (await db.rows('boards').get(row.id))?.updated_at ?? '';
    // Penghapusan sudah terkirim ke server sebelum pengguna menekan Urungkan.
    await db.outbox.clear();
    await undo();
    const restored = await boards.get(row.id);
    expect(Date.parse(restored?.updated_at ?? '')).toBeGreaterThan(Date.parse(deletedAt));
    expect((await db.outbox.toArray()).map((e) => e.rowId)).toEqual([row.id]);
  });
});
