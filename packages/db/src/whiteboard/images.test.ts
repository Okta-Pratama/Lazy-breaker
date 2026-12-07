import { newId, type Scene } from '@lazy-breaker/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LazyBreakerDb } from '../local/database';
import { createRepository } from '../repo/repository';
import { FakeWhiteboardRemote } from '../testing';
import { blobToDataUrl, createWhiteboardImages, imagePath, type WhiteboardImages } from './images';

const A = '11111111-1111-4111-8111-111111111111';
const SPACE = '33333333-3333-4333-8333-333333333333';
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

let db: LazyBreakerDb;
let remote: FakeWhiteboardRemote;
let images: WhiteboardImages;
let n = 0;
let clock = Date.UTC(2026, 11, 7, 8, 0, 0);
const repoDeps = { now: () => (clock += 1000), newId, userId: () => A };

const withImage = (dataURL?: string): Scene => ({
  elements: [
    { id: 'img1', type: 'image', version: 1, versionNonce: 1, isDeleted: false, fileId: 'f1' },
  ],
  appState: {},
  files: { f1: { id: 'f1', mimeType: 'image/png', created: 1, ...(dataURL ? { dataURL } : {}) } },
});

async function createBoard() {
  return createRepository(db, 'whiteboards', repoDeps).create({
    space_id: SPACE,
    title: 'Papan',
    scene: { elements: [], appState: {} },
    scene_path: null,
    thumbnail_path: null,
    template: null,
    version: 1,
    is_pinned: false,
    lock_user_id: null,
    lock_expires_at: null,
  });
}

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-wb-img-${String(++n)}`);
  await db.open();
  remote = new FakeWhiteboardRemote({ userId: A });
  images = createWhiteboardImages({ db, remote, ...repoDeps });
});

afterEach(async () => {
  await db.delete();
});

describe('unggah gambar', () => {
  it('sekali per file: ke Storage, dicatat di whiteboard_files, disimpan offline', async () => {
    const board = await createBoard();
    await images.upload(board, withImage(PNG));
    await images.upload(board, withImage(PNG));

    const path = imagePath(A, board.id, 'f1', 'image/png');
    expect(path).toBe(`${A}/${board.id}/img-f1.png`);
    expect(remote.blobs.get(path)?.size).toBe(70);
    const rows = await db.rows('whiteboard_files').toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      whiteboard_id: board.id,
      space_id: SPACE,
      excalidraw_file_id: 'f1',
      storage_path: path,
      mime_type: 'image/png',
      size_bytes: 70,
    });
    expect(await db.whiteboard_file_cache.get(`${board.id}:f1`)).toMatchObject({ dataURL: PNG });
  });

  it('offline: error dilempar, tidak ada yang tercatat', async () => {
    const board = await createBoard();
    remote.online = false;
    await expect(images.upload(board, withImage(PNG))).rejects.toMatchObject({ code: 'offline' });
    expect(await db.rows('whiteboard_files').count()).toBe(0);
  });
});

describe('isi ulang gambar saat memuat', () => {
  it('dari cache offline dulu, lalu dari Storage (dan disimpan ke cache)', async () => {
    const board = await createBoard();
    await images.upload(board, withImage(PNG));
    expect((await images.hydrate(board, withImage())).files.f1?.dataURL).toBe(PNG);

    await db.whiteboard_file_cache.clear();
    const hydrated = await images.hydrate(board, withImage());
    expect(hydrated.files.f1?.dataURL).toBe(PNG);
    expect(await db.whiteboard_file_cache.count()).toBe(1);
  });

  it('baris whiteboard_files belum tertarik sync: path dihitung dari pemilik papan', async () => {
    const board = await createBoard();
    remote.blobs.set(imagePath(A, board.id, 'f1', 'image/png'), await (await fetch(PNG)).blob());
    expect((await images.hydrate(board, withImage())).files.f1?.dataURL).toBe(PNG);
  });

  it('offline tanpa cache: gambar dibiarkan kosong, papan tetap terbuka', async () => {
    const board = await createBoard();
    remote.online = false;
    const hydrated = await images.hydrate(board, withImage());
    expect(hydrated.files.f1?.dataURL).toBeUndefined();
  });
});

it('blobToDataUrl kebalikan dari fetch(dataURL)', async () => {
  const blob = await (await fetch(PNG)).blob();
  expect(await blobToDataUrl(blob, 'image/png')).toBe(PNG);
});
