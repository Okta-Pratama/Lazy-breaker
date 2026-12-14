import { newId, type RowOf } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { enqueue } from '../local/outbox';
import { FakeGateway } from '../testing';
import { SyncEngine, type SpaceEvent } from './engine';

/**
 * Masuk & keluar ruang tim (11-fitur-tim §7.4). FakeGateway tidak meniru RLS keanggotaan, jadi
 * "baris lama ruang yang baru dimasuki" dibuat dengan `serverWriteLate` (updated_at di belakang
 * cursor) — persis kasus yang tidak terambil pull biasa.
 */
const ME = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const PERSONAL = '0193a000-0000-7000-8000-000000000001';
const TEAM = '0193a000-0000-7000-8000-000000000002';
let clock = Date.UTC(2026, 11, 7, 8, 0, 0);
const now = () => (clock += 1000);
const iso = (ms: number) => new Date(ms).toISOString();

function space(id: string, kind: 'personal' | 'team', owner = ME): RowOf<'spaces'> {
  const t = now();
  return {
    id,
    user_id: owner,
    kind,
    name: kind === 'team' ? 'Tim' : 'Ruang Pribadi',
    color: null,
    settings: {},
    created_at: iso(t),
    updated_at: iso(t),
    deleted_at: null,
  };
}

function member(
  spaceId: string,
  user: string,
  role: RowOf<'space_members'>['role'],
): RowOf<'space_members'> {
  const t = now();
  return {
    id: newId(t),
    space_id: spaceId,
    user_id: user,
    role,
    consented_at: iso(t),
    joined_at: iso(t),
    created_at: iso(t),
    updated_at: iso(t),
    deleted_at: null,
  };
}

function board(spaceId: string, title: string, user = OTHER): RowOf<'boards'> {
  const t = now();
  return {
    id: newId(t),
    user_id: user,
    space_id: spaceId,
    title,
    description: null,
    color: null,
    position: 0,
    is_archived: false,
    created_at: iso(t),
    updated_at: iso(t),
    deleted_at: null,
  };
}

let db: LazyBreakerDb;
let gateway: FakeGateway;
let engine: SyncEngine;
let events: SpaceEvent[];
let dbCount = 0;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-spaces-${String(++dbCount)}`);
  await db.open();
  gateway = new FakeGateway({ userId: ME });
  engine = new SyncEngine({ db, gateway, now, userId: () => ME });
  events = [];
  engine.subscribeSpaceEvents((e) => events.push(e));
  // Akun sudah berjalan: Ruang Pribadi + Papan Utama.
  gateway.serverWrite('spaces', space(PERSONAL, 'personal'));
  gateway.serverWrite('space_members', member(PERSONAL, ME, 'owner'));
  gateway.serverWrite('boards', board(PERSONAL, 'Papan Utama', ME));
  await engine.syncNow();
  events = [];
});

afterEach(async () => {
  await db.delete();
});

describe('ruang tim di sync engine', () => {
  it('sync pertama tidak menarik ulang ruang yang sudah ikut tertarik', async () => {
    expect(events).toEqual([]);
    expect(await db.rows('boards').count()).toBe(1);
  });

  it('masuk ruang: baris lama ruang itu (di belakang cursor) ditarik penuh sekali', async () => {
    const old = board(TEAM, 'Board lama tim');
    gateway.serverWriteLate('spaces', space(TEAM, 'team', OTHER), 3_600_000);
    gateway.serverWriteLate('boards', old, 3_600_000);
    gateway.serverWrite('space_members', member(TEAM, ME, 'editor'));

    await engine.syncNow();

    expect((await db.rows('boards').get(old.id))?.title).toBe('Board lama tim');
    expect((await db.rows('spaces').get(TEAM))?.name).toBe('Tim');
    expect(events).toEqual([{ type: 'joined', spaceId: TEAM }]);

    // Putaran berikutnya tidak menarik penuh lagi.
    events = [];
    await engine.syncNow();
    expect(events).toEqual([]);
  });

  it('keluar ruang: data lokal ruang itu dibuang, ruang lain utuh', async () => {
    const mine = member(TEAM, ME, 'editor');
    gateway.serverWrite('spaces', space(TEAM, 'team', OTHER));
    gateway.serverWrite('space_members', mine);
    gateway.serverWrite('space_members', member(TEAM, OTHER, 'owner'));
    const teamBoard = board(TEAM, 'Board tim');
    gateway.serverWrite('boards', teamBoard);
    await engine.syncNow();
    expect(events).toEqual([{ type: 'joined', spaceId: TEAM }]);
    events = [];

    await db.whiteboard_drafts.put({
      id: 'wb-pribadi',
      scene: {},
      baseVersion: 0,
      revision: 0,
      updatedAt: iso(now()),
    });
    gateway.serverWrite('space_members', { ...mine, deleted_at: iso(now()) });
    await engine.syncNow();

    expect(await db.rows('boards').get(teamBoard.id)).toBeUndefined();
    expect(await db.outbox.where('table').equals('boards').count()).toBe(0);
    expect(await db.rows('boards').count()).toBe(1); // Papan Utama tetap
    expect(
      (await db.rows('space_members').toArray()).filter((m) => m.space_id === TEAM),
    ).toHaveLength(1); // hanya baris keanggotaan saya (ditandai keluar)
    expect(await db.whiteboard_drafts.get('wb-pribadi')).toBeDefined();
    expect(events).toEqual([{ type: 'removed', spaceId: TEAM, droppedChanges: 0 }]);
  });

  it('dikeluarkan saat ada perubahan antre: jumlah perubahan yang dibuang dilaporkan', async () => {
    const mine = member(TEAM, ME, 'editor');
    gateway.serverWrite('spaces', space(TEAM, 'team', OTHER));
    gateway.serverWrite('space_members', mine);
    const teamBoard = board(TEAM, 'Board tim');
    gateway.serverWrite('boards', teamBoard);
    await engine.syncNow();
    events = [];

    gateway.serverWrite('space_members', { ...mine, deleted_at: iso(now()) });
    await engine.pull();
    await db.transaction('rw', [db.rows('boards'), db.outbox], async () => {
      await db.rows('boards').put({ ...teamBoard, title: 'Edit offline' });
      await enqueue(db, 'boards', teamBoard.id, now());
    });
    await engine.reconcileSpaces();

    expect(events).toEqual([{ type: 'removed', spaceId: TEAM, droppedChanges: 1 }]);
    expect(await db.outbox.count()).toBe(0);
  });

  it('ruang dihapus owner: diperlakukan seperti keluar', async () => {
    const team = space(TEAM, 'team', OTHER);
    gateway.serverWrite('spaces', team);
    gateway.serverWrite('space_members', member(TEAM, ME, 'viewer'));
    gateway.serverWrite('boards', board(TEAM, 'Board tim'));
    await engine.syncNow();
    events = [];

    gateway.serverWrite('spaces', { ...team, deleted_at: iso(now()) });
    await engine.syncNow();

    expect(events).toEqual([{ type: 'removed', spaceId: TEAM, droppedChanges: 0 }]);
    expect(await db.rows('boards').count()).toBe(1);
  });

  it('masuk lagi setelah keluar: ditarik penuh lagi', async () => {
    const mine = member(TEAM, ME, 'editor');
    const teamBoard = board(TEAM, 'Board tim');
    gateway.serverWrite('spaces', space(TEAM, 'team', OTHER));
    gateway.serverWrite('space_members', mine);
    gateway.serverWrite('boards', teamBoard);
    await engine.syncNow();
    gateway.serverWrite('space_members', { ...mine, deleted_at: iso(now()) });
    await engine.syncNow();
    events = [];

    gateway.serverWrite('space_members', { ...mine, deleted_at: null });
    await engine.syncNow();

    expect(events).toEqual([{ type: 'joined', spaceId: TEAM }]);
    expect((await db.rows('boards').get(teamBoard.id))?.title).toBe('Board tim');
  });

  it('baris buatan anggota lain dikirim sebagai update, bukan upsert (RLS insert = pembuat)', async () => {
    gateway.serverWrite('spaces', space(TEAM, 'team', OTHER));
    gateway.serverWrite('space_members', member(TEAM, ME, 'editor'));
    const theirs = board(TEAM, 'Board milik OTHER');
    gateway.serverWrite('boards', theirs);
    await engine.syncNow();

    await db.transaction('rw', [db.rows('boards'), db.outbox], async () => {
      await db.rows('boards').put({ ...theirs, title: 'Diubah saya' });
      await enqueue(db, 'boards', theirs.id, now());
    });
    const report = await engine.syncNow();

    expect(report.dead).toBe(0);
    expect(gateway.get('boards', theirs.id)?.title).toBe('Diubah saya');
    expect(gateway.pushModes.get(theirs.id)).toBe('update');
  });

  it('tanpa userId engine tidak menyentuh ruang (kompatibel dengan pemakaian lama)', async () => {
    const plain = new SyncEngine({ db, gateway, now });
    gateway.serverWrite('space_members', member(TEAM, ME, 'editor'));
    await expect(plain.syncNow()).resolves.toMatchObject({ error: null });
  });
});
