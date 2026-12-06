import 'fake-indexeddb/auto';
import { newId } from '@lazy-breaker/core';
import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LazyBreakerDb } from '../../src/local/database';
import { createSupabaseClient, type LbSupabaseClient } from '../../src/remote/supabase-client';
import { SupabaseGateway } from '../../src/remote/supabase-gateway';
import { createRepository } from '../../src/repo/repository';
import { SyncEngine } from '../../src/sync/engine';
import { readLocalSupabase } from './local-supabase';

/**
 * Uji ujung-ke-ujung terhadap Supabase LOKAL (Docker): RLS, upsert, pull, konflik sesi.
 * Jalankan: `pnpm db:start && pnpm test:int`. Dilewati otomatis jika Supabase lokal mati.
 */
const local = readLocalSupabase();
const run = local ? describe : describe.skip;

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    get: (k: string) => Promise.resolve(map.get(k) ?? null),
    set: (k: string, v: string) => Promise.resolve(void map.set(k, v)),
    remove: (k: string) => Promise.resolve(void map.delete(k)),
  };
};

interface Device {
  userId: string;
  client: LbSupabaseClient;
  db: LazyBreakerDb;
  engine: SyncEngine;
}

run('sinkronisasi dengan Supabase lokal', () => {
  const cfg = local ?? { url: '', anonKey: '', serviceKey: '' };
  let admin: ReturnType<typeof createClient>;
  const stamp = String(Date.now());
  const users: string[] = [];
  const dbs: LazyBreakerDb[] = [];
  let a: string;
  let b: string;
  let spaceA: string;

  /** Ruang Pribadi dibuat trigger pendaftaran (About #72). */
  async function personalSpace(userId: string): Promise<string> {
    const { data, error } = await admin
      .from('spaces')
      .select('id')
      .eq('user_id', userId)
      .eq('kind', 'personal')
      .single();
    if (error) throw error;
    return (data as { id: string }).id;
  }

  async function makeUser(name: string): Promise<string> {
    const { data, error } = await admin.auth.admin.createUser({
      email: `${name}-${stamp}@test.local`,
      password: 'rahasia-uji-123',
      email_confirm: true,
    });
    if (error) throw error;
    users.push(data.user.id);
    return data.user.id;
  }

  async function device(userId: string, email: string): Promise<Device> {
    const client = createSupabaseClient({
      url: cfg.url,
      anonKey: cfg.anonKey,
      storage: memoryStorage(),
    });
    const { error } = await client.auth.signInWithPassword({
      email,
      password: 'rahasia-uji-123',
    });
    if (error) throw error;
    const db = new LazyBreakerDb(`lb-int-${userId}-${String(dbs.length)}`);
    dbs.push(db);
    await db.open();
    const engine = new SyncEngine({ db, gateway: new SupabaseGateway(client), now: Date.now });
    return { userId, client, db, engine };
  }

  beforeAll(async () => {
    admin = createClient(cfg.url, cfg.serviceKey, { auth: { persistSession: false } });
    a = await makeUser('a');
    b = await makeUser('b');
    spaceA = await personalSpace(a);
  });

  afterAll(async () => {
    for (const db of dbs) await db.delete();
    for (const id of users) await admin.auth.admin.deleteUser(id);
  });

  it('data dari perangkat 1 muncul di perangkat 2 milik pengguna yang sama', async () => {
    const phone = await device(a, `a-${stamp}@test.local`);
    const laptop = await device(a, `a-${stamp}@test.local`);
    const boards = createRepository(phone.db, 'boards', {
      now: Date.now,
      newId,
      userId: () => a,
    });

    const row = await boards.create({
      title: 'Dari HP',
      description: null,
      color: null,
      position: 9,
      is_archived: false,
      space_id: spaceA,
    });
    expect((await phone.engine.syncNow()).pushed).toBeGreaterThanOrEqual(1);
    await laptop.engine.syncNow();

    expect((await laptop.db.rows('boards').get(row.id))?.title).toBe('Dari HP');
    // Data awal dari trigger pendaftaran juga ikut tertarik.
    expect(await laptop.db.rows('activity_types').count()).toBe(7);

    // Pull BERIKUTNYA (inkremental, memakai cursor) juga harus berhasil dan membawa perubahan.
    await boards.update(row.id, { title: 'Diubah di HP' });
    await phone.engine.syncNow();
    const second = await laptop.engine.syncNow();
    expect(second.error).toBeNull();
    expect((await laptop.db.rows('boards').get(row.id))?.title).toBe('Diubah di HP');

    // Baris "dibuat offline" dengan jam perangkat yang tertinggal tetap sampai ke perangkat lain.
    const old = '2020-01-01T00:00:00.000Z';
    const offlineId = newId(Date.now());
    await phone.db.transaction('rw', [phone.db.rows('boards'), phone.db.outbox], async () => {
      await phone.db.rows('boards').put({
        id: offlineId,
        user_id: a,
        title: 'Dibuat offline',
        description: null,
        color: null,
        position: 1,
        is_archived: false,
        space_id: spaceA,
        created_at: old,
        updated_at: old,
        deleted_at: null,
      });
      await phone.db.outbox.add({
        table: 'boards',
        rowId: offlineId,
        createdAt: old,
        attempts: 0,
        revision: 0,
      });
    });
    await phone.engine.syncNow();
    await laptop.engine.syncNow();
    expect((await laptop.db.rows('boards').get(offlineId))?.title).toBe('Dibuat offline');
  });

  it('pengguna lain tidak menerima data A, dan tulisan ke user_id A masuk antrean gagal', async () => {
    const other = await device(b, `b-${stamp}@test.local`);
    await other.engine.syncNow();
    const visible = await other.db.rows('boards').toArray();
    expect(visible.every((r) => r.user_id === b)).toBe(true);

    const t = new Date().toISOString();
    await other.db.transaction('rw', [other.db.rows('boards'), other.db.outbox], async () => {
      const id = newId(Date.now());
      await other.db.rows('boards').put({
        id,
        user_id: a,
        title: 'Titipan',
        description: null,
        color: null,
        position: 0,
        is_archived: false,
        space_id: spaceA,
        created_at: t,
        updated_at: t,
        deleted_at: null,
      });
      await other.db.outbox.add({
        table: 'boards',
        rowId: id,
        createdAt: t,
        attempts: 0,
        revision: 0,
      });
    });

    const report = await other.engine.syncNow();
    expect(report.dead).toBe(1);
    expect((await other.db.outbox_dead.toArray())[0]?.code).toBe('42501');
  });
});
