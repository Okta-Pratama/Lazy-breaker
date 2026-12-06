import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { discardDead, retryDead } from './dead-letter';

const TS = '2026-12-01T00:00:00.000Z';
let db: LazyBreakerDb;
let n = 0;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-dead-${String(++n)}`);
  await db.open();
  await db.rows('boards').put({
    id: 'b1',
    user_id: 'u',
    title: 'Ditolak',
    description: null,
    color: null,
    position: 0,
    is_archived: false,
    space_id: 's',
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  });
  await db.sync_cursors.put({ table: 'boards', updatedAt: TS, id: 'b0' });
  await db.outbox_dead.add({
    table: 'boards',
    rowId: 'b1',
    payload: {},
    code: '42501',
    message: 'rls',
    failedAt: TS,
  });
});

afterEach(async () => {
  await db.delete();
});

describe('antrean gagal', () => {
  it('coba lagi memindahkan entri kembali ke outbox', async () => {
    const [dead] = await db.outbox_dead.toArray();
    await retryDead(db, dead?.seq ?? -1, Date.parse(TS));
    expect(await db.outbox_dead.count()).toBe(0);
    expect((await db.outbox.toArray()).map((e) => e.rowId)).toEqual(['b1']);
  });

  it('buang perubahan menghapus baris lokal dan mereset cursor agar versi server ditarik ulang', async () => {
    const [dead] = await db.outbox_dead.toArray();
    await discardDead(db, dead?.seq ?? -1);
    expect(await db.outbox_dead.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    expect(await db.rows('boards').get('b1')).toBeUndefined();
    expect(await db.sync_cursors.get('boards')).toBeUndefined();
  });
});
