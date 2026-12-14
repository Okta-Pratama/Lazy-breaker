import { newId } from '@lazy-breaker/core';
import { LazyBreakerDb } from '@lazy-breaker/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedProfile } from '@/test/render-app';
import { claimLocalData, LOCAL_OWNER_KEY } from './local-data';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

let db: LazyBreakerDb;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-local-data-${newId(Date.now())}`);
  await db.open();
});

afterEach(async () => {
  await db.delete();
});

/** Penghapus palsu yang meniru `clearLocalData`: database dikosongkan. */
function fakeClear() {
  return vi.fn(async () => {
    await db.delete();
    await db.open();
  });
}

describe('claimLocalData', () => {
  it('akun yang sama masuk lagi: data lokal (termasuk antrean) tetap', async () => {
    await seedProfile(db, A, true);
    await db.kv.put({ key: LOCAL_OWNER_KEY, value: A });
    const clear = fakeClear();

    await expect(claimLocalData(db, A, clear)).resolves.toBe(false);
    expect(clear).not.toHaveBeenCalled();
    expect(await db.rows('profiles').count()).toBe(1);
  });

  it('akun lain masuk setelah sesi berakhir tanpa Keluar: data akun lama dihapus', async () => {
    await seedProfile(db, A, true);
    await db.kv.put({ key: LOCAL_OWNER_KEY, value: A });
    const clear = fakeClear();

    await expect(claimLocalData(db, B, clear)).resolves.toBe(true);
    expect(clear).toHaveBeenCalledOnce();
    expect(await db.rows('profiles').count()).toBe(0);
    expect((await db.kv.get(LOCAL_OWNER_KEY))?.value).toBe(B);
  });

  it('data lama tanpa penanda pemilik (sebelum perbaikan ini) milik akun lain: dihapus', async () => {
    await seedProfile(db, A, true);
    const clear = fakeClear();

    await expect(claimLocalData(db, B, clear)).resolves.toBe(true);
    expect(clear).toHaveBeenCalledOnce();
    expect((await db.kv.get(LOCAL_OWNER_KEY))?.value).toBe(B);
  });

  it('data lama tanpa penanda pemilik milik akun yang sama: tetap, lalu ditandai', async () => {
    await seedProfile(db, A, true);
    const clear = fakeClear();

    await expect(claimLocalData(db, A, clear)).resolves.toBe(false);
    expect(clear).not.toHaveBeenCalled();
    expect(await db.rows('user_settings').count()).toBe(1);
    expect((await db.kv.get(LOCAL_OWNER_KEY))?.value).toBe(A);
  });

  it('baris ruang tim buatan anggota lain bukan tanda akun lain: data tetap', async () => {
    await seedProfile(db, A, true);
    const team = newId(Date.now());
    const ts = '2026-12-01T00:00:00.000Z';
    const base = { created_at: ts, updated_at: ts, deleted_at: null };
    await db.rows('spaces').put({
      ...base,
      id: team,
      user_id: B,
      kind: 'team',
      name: 'Tim',
      color: null,
      settings: {},
    });
    await db.rows('space_members').put({
      ...base,
      id: newId(Date.now()),
      user_id: B,
      space_id: team,
      role: 'owner',
      consented_at: ts,
      joined_at: ts,
    });
    const clear = fakeClear();

    await expect(claimLocalData(db, A, clear)).resolves.toBe(false);
    expect(clear).not.toHaveBeenCalled();
    expect(await db.rows('spaces').count()).toBe(2);
  });

  it('database kosong (setelah Keluar): tidak ada yang dihapus, pemilik dicatat', async () => {
    const clear = fakeClear();
    await expect(claimLocalData(db, B, clear)).resolves.toBe(false);
    expect(clear).not.toHaveBeenCalled();
    expect((await db.kv.get(LOCAL_OWNER_KEY))?.value).toBe(B);
  });
});
