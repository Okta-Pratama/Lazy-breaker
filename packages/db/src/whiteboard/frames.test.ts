import { inspectFrame, newId, type Scene, type SceneElement } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { createRepository } from '../repo/repository';
import { FakeWhiteboardRemote } from '../testing';
import { createWhiteboardFrames, type WhiteboardFrames } from './frames';

const A = '11111111-1111-4111-8111-111111111111';
const SPACE = '33333333-3333-4333-8333-333333333333';
const REF = '44444444-4444-4444-8444-444444444444';

let clock = Date.UTC(2026, 11, 25, 7);
let n = 0;
let db: LazyBreakerDb;
let remote: FakeWhiteboardRemote;
let frames: WhiteboardFrames;
let boardId: string;
const deps = { now: () => (clock += 1000), newId, userId: () => A };
const render = vi.fn((_scene: unknown, id: string, theme: string) =>
  Promise.resolve(new Blob([`${id}-${theme}`])),
);

const el = (id: string, version = 1, extra: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version,
  versionNonce: version,
  isDeleted: false,
  ...extra,
});
const scene = (contentVersion: number, withFrame = true): Scene => ({
  elements: [
    ...(withFrame ? [el('f', 1, { type: 'frame', width: 390, height: 844, name: 'Masuk' })] : []),
    el('isi', contentVersion, { frameId: 'f' }),
  ],
  appState: {},
  files: {},
});

/** Papan tersimpan di server pada versi ini, dan perangkat ini memegang isinya. */
async function saved(version: number, content: Scene) {
  await db.rows('whiteboards').update(boardId, { version });
  await db.whiteboard_scene_cache.put({ id: boardId, version, scenePath: 'x', scene: content });
}
const useInCard = (frameId: string) =>
  createRepository(db, 'cards', deps).create({
    space_id: SPACE,
    board_id: REF,
    column_id: REF,
    title: 'Kartu',
    description: null,
    activity_type_id: null,
    priority: 2,
    labels: [],
    checklist: [],
    due_at: null,
    estimate_minutes: null,
    position: 0,
    completed_at: null,
    linked_whiteboard_id: boardId,
    linked_whiteboard_frame_id: frameId,
    linked_book_id: null,
    assignee_id: null,
  });
const row = async () => (await db.rows('whiteboard_frames').toArray())[0];
async function attached() {
  const frame = await frames.attach(boardId, 'f');
  if (!frame) throw new Error('bingkai tidak terpasang');
  await useInCard(frame.id);
  return frame;
}

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-frames-${String(++n)}`);
  await db.open();
  remote = new FakeWhiteboardRemote({ userId: A });
  render.mockClear();
  const board = await createRepository(db, 'whiteboards', deps).create({
    space_id: SPACE,
    title: 'Rancangan',
    scene: { elements: [], appState: {} },
    scene_path: null,
    thumbnail_path: null,
    template: null,
    version: 1,
    is_pinned: false,
    lock_user_id: null,
    lock_expires_at: null,
  });
  boardId = board.id;
  let nonce = 0;
  frames = createWhiteboardFrames({
    ...deps,
    db,
    remote,
    nonce: () => `n${String(++nonce)}`,
    inspect: (s, id) => inspectFrame(s as Scene, id),
    render,
    loadScene: async (id) =>
      (await db.whiteboard_drafts.get(id))?.scene ??
      (await db.whiteboard_scene_cache.get(id))?.scene,
  });
  await saved(2, scene(1));
});
afterEach(async () => {
  await db.delete();
});

describe('attach', () => {
  it('mencatat bingkai dan mengunggah gambar terang & gelap', async () => {
    const frame = await attached();
    expect(frame).toMatchObject({ name: 'Masuk', width: 390, height: 844, scene_version: 2 });
    expect(frame.image_path).toBe(`${A}/${boardId}/frame-n1.png`);
    expect([...remote.blobs.keys()]).toEqual([frame.image_path, frame.image_dark_path]);
  });

  it('memakai bingkai yang sama lagi tidak menggambar ulang', async () => {
    const first = await attached();
    const again = await frames.attach(boardId, 'f');
    expect(again?.id).toBe(first.id);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it('bingkai yang tidak ada: null, tanpa baris', async () => {
    expect(await frames.attach(boardId, 'x')).toBeNull();
    expect(await row()).toBeUndefined();
  });

  it('offline: baris tetap dibuat, gambar tampil di perangkat ini, lalu dikirim saat online', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    remote.online = false;
    const frame = await attached();
    expect(frame.image_path).toBeNull();
    expect(await frames.image(frame, 'light')).not.toBeNull();
    remote.online = true;
    await frames.refresh(boardId);
    expect((await row())?.image_path).not.toBeNull();
  });
});

describe('refresh', () => {
  it('isi berubah: gambar baru, gambar lama dihapus', async () => {
    const old = await attached();
    await saved(3, scene(2));
    await frames.refresh(boardId);
    const now = await row();
    expect(now).toMatchObject({ scene_version: 3 });
    expect(now?.image_path).not.toBe(old.image_path);
    expect([...remote.blobs.keys()]).toEqual([now?.image_path, now?.image_dark_path]);
  });

  it('isi bingkai tetap atau tidak dipakai kartu: tidak digambar', async () => {
    await frames.attach(boardId, 'f');
    await saved(3, scene(2));
    await frames.refresh(boardId);
    expect(render).toHaveBeenCalledTimes(2);
    const frame = await row();
    await useInCard(frame?.id ?? '');
    await saved(4, scene(1));
    await frames.refresh(boardId);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it('perangkat yang isinya tertinggal tidak menimpa gambar', async () => {
    await attached();
    await saved(3, scene(2));
    await db.rows('whiteboards').update(boardId, { version: 4 });
    await frames.refresh(boardId);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it('ada draf yang lebih baru: menunggu draf itu tersimpan', async () => {
    await attached();
    await saved(3, scene(2));
    await db.whiteboard_drafts.put({
      id: boardId,
      scene: scene(3),
      baseVersion: 3,
      revision: 1,
      updatedAt: '',
    });
    await frames.refresh(boardId);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it('bingkai dihapus ditandai, lalu kembali bila dihapusnya diurungkan', async () => {
    await attached();
    await saved(3, scene(1, false));
    await frames.refresh(boardId);
    expect((await row())?.removed_at).not.toBeNull();
    await saved(4, scene(1));
    await frames.refresh(boardId);
    expect((await row())?.removed_at).toBeNull();
    expect(render).toHaveBeenCalledTimes(2);
  });
});

describe('image', () => {
  it('mengunduh sekali, lalu memakai salinan di perangkat; offline memakai yang lama', async () => {
    const frame = await attached();
    await db.whiteboard_frame_cache.clear();
    const download = vi.spyOn(remote, 'downloadFile');
    await frames.image(frame, 'dark');
    await frames.image(frame, 'dark');
    expect(download).toHaveBeenCalledTimes(1);
    remote.online = false;
    const newer = { ...frame, content_hash: 'baru', scene_version: 9 };
    expect(await frames.image(newer, 'dark')).not.toBeNull();
    expect(await frames.image(newer, 'light')).toBeNull();
  });
});
