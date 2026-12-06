import { newId } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { createRepository, RepositoryValidationError } from './repository';

const A = '11111111-1111-4111-8111-111111111111';
const SPACE = '33333333-3333-4333-8333-333333333333';
let clock = Date.UTC(2026, 11, 1, 8, 0, 0);
const deps = { now: () => (clock += 1000), newId, userId: () => A };

let db: LazyBreakerDb;
let n = 0;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-repo-${String(++n)}`);
  await db.open();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await db.delete();
});

describe('repository', () => {
  it('create mengisi id, user_id, waktu, dan mengantre di outbox', async () => {
    const boards = createRepository(db, 'boards', deps);
    const row = await boards.create({
      title: 'Papan Kuliah',
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      space_id: SPACE,
    });

    expect(row.user_id).toBe(A);
    expect(row.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(row.deleted_at).toBeNull();
    expect(await db.rows('boards').get(row.id)).toEqual(row);
    const outbox = await db.outbox.toArray();
    expect(outbox.map((e) => [e.table, e.rowId])).toEqual([['boards', row.id]]);
  });

  it('create memakai id pilihan pemanggil (file buku diunggah lebih dulu ke {user}/{id})', async () => {
    const boards = createRepository(db, 'boards', deps);
    const id = '01938a6e-6c00-7000-8000-0000000000aa';
    const row = await boards.create(
      {
        title: 'Dengan id',
        description: null,
        color: null,
        position: 0,
        is_archived: false,
        space_id: SPACE,
      },
      { id },
    );
    expect(row.id).toBe(id);
    expect(await db.rows('boards').get(id)).toEqual(row);
  });

  it('create atomik: jika outbox gagal, baris tidak tersimpan', async () => {
    const boards = createRepository(db, 'boards', deps);
    vi.spyOn(db.outbox, 'add').mockRejectedValue(new Error('disk penuh'));

    await expect(
      boards.create({
        title: 'Gagal',
        description: null,
        color: null,
        position: 0,
        is_archived: false,
        space_id: SPACE,
      }),
    ).rejects.toThrow('disk penuh');
    expect(await db.rows('boards').count()).toBe(0);
  });

  it('update mengubah baris, menaikkan updated_at, dan menggabung antrean', async () => {
    const boards = createRepository(db, 'boards', deps);
    const row = await boards.create({
      title: 'Lama',
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      space_id: SPACE,
    });

    const updated = await boards.update(row.id, { title: 'Baru' });

    expect(updated.title).toBe('Baru');
    expect(updated.updated_at > row.updated_at).toBe(true);
    expect(await db.outbox.count()).toBe(1);
  });

  it('softDelete menyembunyikan baris dari get dan list', async () => {
    const boards = createRepository(db, 'boards', deps);
    const keep = await boards.create({
      title: 'Simpan',
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      space_id: SPACE,
    });
    const gone = await boards.create({
      title: 'Hapus',
      description: null,
      color: null,
      position: 1,
      is_archived: false,
      space_id: SPACE,
    });

    await boards.softDelete(gone.id);

    expect(await boards.get(gone.id)).toBeUndefined();
    expect((await boards.list()).map((b) => b.id)).toEqual([keep.id]);
    expect((await db.rows('boards').get(gone.id))?.deleted_at).not.toBeNull();
  });

  it('menolak data tidak valid dengan pesan per kolom, tanpa menyimpan apa pun', async () => {
    const boards = createRepository(db, 'boards', deps);

    const attempt = boards.create({
      title: '',
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      space_id: SPACE,
    });

    await expect(attempt).rejects.toBeInstanceOf(RepositoryValidationError);
    await expect(attempt).rejects.toMatchObject({ fields: ['title'] });
    expect(await db.rows('boards').count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it('tabel ber-pk user_id (user_settings) bisa di-upsert lewat update', async () => {
    const settings = createRepository(db, 'user_settings', deps);
    await db.rows('user_settings').put({
      user_id: A,
      schedule: {},
      guard: {},
      productivity: {},
      wakeup: {},
      coach: {},
      ui: {},
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
    });

    const row = await settings.update(A, { productivity: { dailyTargetMinutes: 120 } });

    expect(row.productivity).toEqual({ dailyTargetMinutes: 120 });
    expect((await db.outbox.toArray())[0]?.rowId).toBe(A);
  });

  it('tabel ber-kunci alami: dua perangkat membuat baris yang sama → id sama (upsert, bukan ganda)', async () => {
    const other = new LazyBreakerDb(`lb-repo-other-${String(n)}`);
    await other.open();
    const BOOK = '01938a6e-6c00-7000-8000-00000000b00c';
    const input = {
      book_id: BOOK,
      device_id: null,
      location: 'page:1',
      percent: 0,
      last_read_at: null,
      finished_at: null,
    };
    const onPhone = await createRepository(db, 'reading_progress', deps).create(input);
    const onLaptop = await createRepository(other, 'reading_progress', deps).create({
      ...input,
      location: 'page:9',
    });
    await other.delete();

    expect(onLaptop.id).toBe(onPhone.id);
    expect(onPhone.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5/);
  });

  it('quota_ledger: satu id per hari untuk "base", id acak untuk penyesuaian manual', async () => {
    const ledger = createRepository(db, 'quota_ledger', deps);
    const row = (reason: 'base' | 'manual_adjust', delta: number) => ({
      ledger_date: '2026-12-01',
      delta_minutes: delta,
      reason,
      ref_table: null,
      ref_id: null,
      note: null,
      created_by: 'engine' as const,
    });
    const base1 = await ledger.create(row('base', 60));
    const base2 = await ledger.create(row('base', 70));
    const manual1 = await ledger.create(row('manual_adjust', 5));
    const manual2 = await ledger.create(row('manual_adjust', 5));

    expect(base2.id).toBe(base1.id);
    expect(manual2.id).not.toBe(manual1.id);
    expect((await ledger.get(base1.id))?.delta_minutes).toBe(70);
  });

  it('softDelete ditolak untuk tabel tanpa deleted_at', async () => {
    const settings = createRepository(db, 'user_settings', deps);
    await expect(settings.softDelete(A)).rejects.toThrow();
  });
});
