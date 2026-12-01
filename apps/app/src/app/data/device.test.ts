import { LazyBreakerDb } from '@lazy-breaker/db';
import { createPlatform } from '@lazy-breaker/platform';
import { afterEach, describe, expect, it } from 'vitest';
import { registerDevice } from './device';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
let db: LazyBreakerDb;

afterEach(async () => {
  await db.delete();
});

describe('registerDevice', () => {
  it('perangkat bersama: id perangkat berbeda untuk tiap akun, tetap sama untuk akun yang sama', async () => {
    const platform = createPlatform('web');
    db = new LazyBreakerDb('lb-device-test');
    await db.open();

    await registerDevice(db, platform, A, Date.UTC(2026, 11, 1));
    const [idA] = (await db.rows('devices').toArray()).map((d) => d.id);
    await db.rows('devices').clear(); // keluar → data lokal dihapus

    await registerDevice(db, platform, B, Date.UTC(2026, 11, 2));
    const [idB] = (await db.rows('devices').toArray()).map((d) => d.id);
    await db.rows('devices').clear();

    await registerDevice(db, platform, A, Date.UTC(2026, 11, 3));
    const [idA2] = (await db.rows('devices').toArray()).map((d) => d.id);

    expect(idA).toBeDefined();
    expect(idB).not.toBe(idA); // baris devices milik A tidak boleh dipakai B (RLS menolak)
    expect(idA2).toBe(idA); // login ulang A tidak membuat baris perangkat baru
  });
});
