import { newId } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import {
  WhiteboardRemoteError,
  type SaveWhiteboardInput,
  type WhiteboardRemote,
  type WhiteboardServerMeta,
} from '../remote/whiteboard-remote';
import { createRepository } from '../repo/repository';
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

/** Server palsu: baris metadata + file .blb, perilakunya meniru RPC save_whiteboard_file. */
class FakeWhiteboardRemote implements WhiteboardRemote {
  rows = new Map<string, { version: number; scenePath: string | null }>();
  files = new Map<string, string>();
  online = true;
  /** Dijalankan tepat sebelum RPC (mensimulasikan perubahan di antara unggah & simpan). */
  beforeSave: (() => Promise<void>) | undefined;

  private check() {
    if (!this.online) throw new WhiteboardRemoteError('offline', 'Failed to fetch');
  }
  uploadScene(path: string, body: string) {
    this.check();
    this.files.set(path, body);
    return Promise.resolve();
  }
  downloadScene(path: string) {
    this.check();
    const body = this.files.get(path);
    if (body === undefined) throw new WhiteboardRemoteError('not-found', path);
    return Promise.resolve(body);
  }
  removeScenes(paths: string[]) {
    this.check();
    for (const p of paths) this.files.delete(p);
    return Promise.resolve();
  }
  async save(input: SaveWhiteboardInput) {
    await this.beforeSave?.();
    this.check();
    const row = this.rows.get(input.id);
    if (!row) throw new WhiteboardRemoteError('not-found', 'WHITEBOARD_NOT_FOUND');
    if (row.version !== input.baseVersion) {
      throw new WhiteboardRemoteError('conflict', 'WHITEBOARD_VERSION_CONFLICT');
    }
    row.version += 1;
    row.scenePath = input.scenePath;
    return row.version;
  }
  fetchMeta(id: string): Promise<WhiteboardServerMeta | null> {
    this.check();
    const row = this.rows.get(id);
    return Promise.resolve(
      row ? { version: row.version, scenePath: row.scenePath, legacyScene: scene() } : null,
    );
  }
  /** "Perangkat lain" menyimpan isi baru langsung ke server. */
  otherDeviceSaves(id: string, content: Scene) {
    const row = this.rows.get(id);
    if (!row) throw new Error('tidak ada');
    // Seperti penyimpan asli: file lama yang ditunjuk server dibersihkan.
    if (row.scenePath) this.files.delete(row.scenePath);
    row.version += 1;
    row.scenePath = `${A}/${id}/scene-v${String(row.version)}-other.blb`;
    this.files.set(row.scenePath, JSON.stringify(content));
  }
}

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
  remote = new FakeWhiteboardRemote();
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
