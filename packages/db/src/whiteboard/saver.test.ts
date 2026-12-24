import { newId } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { enqueue } from '../local/outbox';
import { createRepository } from '../repo/repository';
import { FakeWhiteboardRemote } from '../testing';
import { createWhiteboardSaver, type WhiteboardSaver, type WhiteboardSaverDeps } from './saver';

const A = '11111111-1111-4111-8111-111111111111';
const SPACE = '33333333-3333-4333-8333-333333333333';

interface El {
  id: string;
  version: number;
  text?: string;
}
interface Scene {
  elements: El[];
}
const scene = (...elements: El[]): Scene => ({ elements });

/** Gabung per elemen sederhana: cukup untuk menguji alur penyimpan (logika asli di core, 5B). */
function mergeScenes(base: unknown, local: unknown, server: unknown) {
  const byId = (s: unknown) => new Map((s as Scene | null)?.elements.map((e) => [e.id, e]) ?? []);
  const b = byId(base);
  const l = byId(local);
  const s = byId(server);
  const conflicts: string[] = [];
  const out: El[] = [];
  for (const id of new Set([...l.keys(), ...s.keys()])) {
    const le = l.get(id);
    const se = s.get(id);
    const be = b.get(id);
    const localChanged = le?.version !== be?.version;
    const serverChanged = se?.version !== be?.version;
    if (localChanged && serverChanged && le?.version !== se?.version) conflicts.push(id);
    const pick = localChanged ? le : se;
    if (pick) out.push(pick);
  }
  return { scene: { elements: out }, conflicts };
}

let clock = Date.UTC(2026, 11, 7, 7, 20, 0);
let nonceCount = 0;
let db: LazyBreakerDb;
let remote: FakeWhiteboardRemote;
let saver: WhiteboardSaver;
let n = 0;

const deps = (): WhiteboardSaverDeps => ({
  db,
  remote,
  userId: () => A,
  now: () => (clock += 1000),
  newId,
  nonce: () => `n${String(++nonceCount)}`,
  codec: {
    encode: (s, meta) => JSON.stringify({ ...(s as Scene), title: meta.title }),
    decode: (body) => ({ elements: (JSON.parse(body) as Scene).elements }),
  },
  merge: mergeScenes,
  conflictTitle: (title) => `${title} (salinan konflik, 7 Des 14.20)`,
  emptyScene: () => scene(),
});

async function createBoard(onServer = true) {
  const repo = createRepository(db, 'whiteboards', {
    now: () => (clock += 1000),
    newId,
    userId: () => A,
  });
  const row = await repo.create({
    space_id: SPACE,
    title: 'Catatan',
    scene: { elements: [], appState: {} },
    scene_path: null,
    thumbnail_path: null,
    template: 'cornell',
    version: 1,
    is_pinned: false,
    lock_user_id: null,
    lock_expires_at: null,
  });
  await db.outbox.clear();
  if (onServer) remote.rows.set(row.id, { version: 1, scenePath: null });
  return row.id;
}

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-wb-${String(++n)}`);
  await db.open();
  nonceCount = 0;
  remote = new FakeWhiteboardRemote({ userId: A });
  saver = createWhiteboardSaver(deps());
});

afterEach(async () => {
  await db.delete();
});

describe('draf lokal', () => {
  it('autosave menyimpan draf berbasis versi baris; revisi naik tiap simpan', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    await saver.saveDraft(id, scene({ id: 'a', version: 2 }));
    const draft = await db.whiteboard_drafts.get(id);
    expect(draft).toMatchObject({
      baseVersion: 1,
      revision: 2,
      scene: scene({ id: 'a', version: 2 }),
    });
    // Draf tidak masuk outbox: isi papan tidak lewat sync engine.
    expect(await db.outbox.count()).toBe(0);
  });

  it('tanpa draf, flush tidak melakukan apa pun', async () => {
    const id = await createBoard();
    expect(await saver.flush(id)).toEqual({ status: 'clean' });
    expect(remote.files.size).toBe(0);
  });
});

describe('simpan ke server', () => {
  it('unggah .blb ke path baru → RPC → draf dihapus, baris & cache lokal diperbarui', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));

    expect(await saver.flush(id)).toEqual({ status: 'saved', version: 2 });

    const path = `${A}/${id}/scene-v2-n1.blb`;
    expect(remote.rows.get(id)).toEqual({ version: 2, scenePath: path });
    expect(JSON.parse(remote.files.get(path) ?? '')).toMatchObject({ title: 'Catatan' });
    expect(await db.whiteboard_drafts.get(id)).toBeUndefined();
    expect(await db.rows('whiteboards').get(id)).toMatchObject({ version: 2, scene_path: path });
    expect(await db.whiteboard_scene_cache.get(id)).toEqual({
      id,
      version: 2,
      scenePath: path,
      scene: scene({ id: 'a', version: 1 }),
    });
    expect(await db.outbox.count()).toBe(0);
  });

  it('simpan berikutnya menghapus file versi lama', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    await saver.flush(id);
    await saver.saveDraft(id, scene({ id: 'a', version: 2 }));
    expect(await saver.flush(id)).toEqual({ status: 'saved', version: 3 });
    expect([...remote.files.keys()]).toEqual([`${A}/${id}/scene-v3-n2.blb`]);
  });

  it('offline: draf tetap ada, tidak ada file tertinggal', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    remote.online = false;
    expect(await saver.flush(id)).toEqual({ status: 'offline' });
    expect(await db.whiteboard_drafts.get(id)).toMatchObject({ baseVersion: 1 });
    expect(remote.files.size).toBe(0);
  });

  it('papan belum terkirim sync: menunggu, file unggahan dibersihkan', async () => {
    const id = await createBoard(false);
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    expect(await saver.flush(id)).toEqual({ status: 'pending' });
    expect(remote.files.size).toBe(0);
    expect(await db.whiteboard_drafts.get(id)).toBeDefined();
  });

  it('papan baru: barisnya dikirim dulu, baru berkasnya, jadi langsung tersimpan', async () => {
    const id = await createBoard(false);
    const order: string[] = [];
    const upload = remote.uploadScene.bind(remote);
    remote.uploadScene = (path, body) => {
      order.push('berkas');
      return upload(path, body);
    };
    saver = createWhiteboardSaver({
      ...deps(),
      pushRows: () => {
        order.push('baris');
        remote.rows.set(id, { version: 1, scenePath: null });
        return Promise.resolve();
      },
    });
    await enqueue(db, 'whiteboards', id, clock);
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    expect(await saver.flush(id)).toEqual({ status: 'saved', version: 2 });
    expect(order).toEqual(['baris', 'berkas']);
  });

  it('papan yang sudah ada di server tidak memicu pengiriman baris', async () => {
    const id = await createBoard();
    const pushRows = vi.fn(() => Promise.resolve());
    saver = createWhiteboardSaver({ ...deps(), pushRows });
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    await saver.flush(id);
    // Judul diubah: antre biasa, tidak menahan simpan isi.
    await enqueue(db, 'whiteboards', id, clock);
    await saver.saveDraft(id, scene({ id: 'a', version: 2 }));
    await saver.flush(id);
    expect(pushRows).not.toHaveBeenCalled();
  });

  it('draf berubah selama simpan: draf disimpan ulang dengan base versi baru', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    remote.beforeSave = async () => {
      remote.beforeSave = undefined;
      await saver.saveDraft(id, scene({ id: 'a', version: 2 }));
    };
    expect(await saver.flush(id)).toEqual({ status: 'saved', version: 2 });
    expect(await db.whiteboard_drafts.get(id)).toMatchObject({
      baseVersion: 2,
      scene: scene({ id: 'a', version: 2 }),
    });
  });

  it('flush bersamaan untuk papan yang sama dijalankan berurutan', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    const [first, second] = await Promise.all([saver.flush(id), saver.flush(id)]);
    expect(first).toEqual({ status: 'saved', version: 2 });
    expect(second).toEqual({ status: 'clean' });
  });
});

describe('konflik', () => {
  it('elemen berbeda diubah di dua tempat → digabung otomatis lalu disimpan', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }, { id: 'b', version: 1 }));
    await saver.flush(id);

    // Perangkat lain mengubah b; perangkat ini mengubah a.
    remote.otherDeviceSaves(id, scene({ id: 'a', version: 1 }, { id: 'b', version: 2 }));
    await saver.saveDraft(id, scene({ id: 'a', version: 2 }, { id: 'b', version: 1 }));

    expect(await saver.flush(id)).toEqual({ status: 'saved', version: 4 });
    const saved = remote.files.get(remote.rows.get(id)?.scenePath ?? '') ?? '';
    expect((JSON.parse(saved) as Scene).elements).toEqual([
      { id: 'a', version: 2 },
      { id: 'b', version: 2 },
    ]);
    // File unggahan yang kalah konflik pertama tidak tertinggal.
    expect([...remote.files.keys()]).toEqual([remote.rows.get(id)?.scenePath]);
  });

  it('elemen yang sama diubah di dua tempat → draf jadi papan salinan, asli = versi server', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    await saver.flush(id);

    remote.otherDeviceSaves(id, scene({ id: 'a', version: 2, text: 'server' }));
    await saver.saveDraft(id, scene({ id: 'a', version: 3, text: 'lokal' }));

    const result = await saver.flush(id);
    if (result.status !== 'conflict-copy') throw new Error(`status ${result.status}`);

    const copy = await db.rows('whiteboards').get(result.copyId);
    expect(copy).toMatchObject({
      title: 'Catatan (salinan konflik, 7 Des 14.20)',
      template: 'cornell',
      space_id: SPACE,
      version: 1,
    });
    // Salinan dikirim lewat sync (outbox); isinya menunggu di draf salinan.
    expect((await db.outbox.toArray()).map((e) => e.rowId)).toEqual([result.copyId]);
    expect(await db.whiteboard_drafts.get(result.copyId)).toMatchObject({
      baseVersion: 1,
      scene: scene({ id: 'a', version: 3, text: 'lokal' }),
    });

    // Papan asli memuat versi server; tidak ada yang hilang.
    expect(await db.whiteboard_drafts.get(id)).toBeUndefined();
    expect(await saver.load(id)).toEqual(scene({ id: 'a', version: 2, text: 'server' }));
    expect(await db.rows('whiteboards').get(id)).toMatchObject({ version: 3 });
  });
});

describe('load', () => {
  it('urutan: draf → cache versi sama → unduh dari server → isi kosong', async () => {
    const id = await createBoard();
    expect(await saver.load(id)).toEqual(scene());

    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    expect(await saver.load(id)).toEqual(scene({ id: 'a', version: 1 }));

    await saver.flush(id);
    expect(await saver.load(id)).toEqual(scene({ id: 'a', version: 1 }));

    // Tarikan sync membawa versi baru dari perangkat lain → cache basi → unduh.
    remote.otherDeviceSaves(id, scene({ id: 'z', version: 1 }));
    const meta = remote.rows.get(id);
    await db
      .rows('whiteboards')
      .update(id, { version: meta?.version, scene_path: meta?.scenePath });
    expect(await saver.load(id)).toEqual(scene({ id: 'z', version: 1 }));
    expect(await db.whiteboard_scene_cache.get(id)).toMatchObject({ version: 3 });
  });

  it('offline dan cache basi: tetap membuka isi cache terakhir', async () => {
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    await saver.flush(id);
    await db.rows('whiteboards').update(id, { version: 9, scene_path: `${A}/${id}/x.blb` });
    remote.online = false;
    expect(await saver.load(id)).toEqual(scene({ id: 'a', version: 1 }));
  });
});

describe('thumbnail', () => {
  it('diunggah bersama simpan; thumbnail lama dibersihkan setelah simpan berikutnya', async () => {
    saver = createWhiteboardSaver({
      ...deps(),
      thumbnail: () => Promise.resolve(new Blob(['png'], { type: 'image/png' })),
    });
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    await saver.flush(id);
    const first = `${A}/${id}/thumb-v2-n2.png`;
    expect(remote.rows.get(id)?.thumbnailPath).toBe(first);
    expect(remote.blobs.has(first)).toBe(true);
    expect(await db.rows('whiteboards').get(id)).toMatchObject({ thumbnail_path: first });

    await saver.saveDraft(id, scene({ id: 'a', version: 2 }));
    await saver.flush(id);
    const second = `${A}/${id}/thumb-v3-n4.png`;
    expect(remote.rows.get(id)?.thumbnailPath).toBe(second);
    expect(remote.blobs.has(first)).toBe(false);
    expect(remote.blobs.has(second)).toBe(true);
  });

  it('gagal membuat thumbnail tidak menghalangi simpan', async () => {
    saver = createWhiteboardSaver({
      ...deps(),
      thumbnail: () => Promise.reject(new Error('canvas tidak tersedia')),
    });
    const id = await createBoard();
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    expect(await saver.flush(id)).toEqual({ status: 'saved', version: 2 });
    expect(remote.rows.get(id)?.thumbnailPath).toBeUndefined();
  });

  it('konflik: thumbnail yang terlanjur diunggah dihapus lagi', async () => {
    saver = createWhiteboardSaver({
      ...deps(),
      thumbnail: () => Promise.resolve(new Blob(['png'], { type: 'image/png' })),
    });
    const id = await createBoard();
    remote.otherDeviceSaves(id, scene({ id: 'b', version: 1 }));
    await saver.saveDraft(id, scene({ id: 'a', version: 1 }));
    expect(await saver.flush(id)).toMatchObject({ status: 'saved', version: 3 });
    // Satu thumbnail dari percobaan pertama (gagal, dibersihkan) + satu yang dipakai.
    expect([...remote.blobs.keys()]).toEqual([remote.rows.get(id)?.thumbnailPath]);
  });
});
