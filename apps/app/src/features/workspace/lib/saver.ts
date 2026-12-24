import {
  conflictCopyTitle,
  decodeBlb,
  emptyScene,
  encodeBlb,
  mergeScenes,
  newId,
  type Scene,
} from '@lazy-breaker/core';
import {
  createWhiteboardImages,
  createWhiteboardSaver,
  type LazyBreakerDb,
  type WhiteboardRemote,
  type WhiteboardSaver,
} from '@lazy-breaker/db';
import { renderThumbnail } from './render';

export interface SaverContext {
  db: LazyBreakerDb;
  remote: WhiteboardRemote;
  userId: string;
  /** Label salinan konflik dari i18n, mis. "salinan konflik, 7 Des 14.20". */
  conflictLabel: (nowMs: number) => string;
  untitled: string;
  /** Jalankan sync sekarang (papan baru harus sampai di server sebelum isinya). */
  syncNow: () => Promise<unknown>;
}

// Satu penyimpan per database + pengguna, supaya antrean simpan per papan dipakai bersama
// oleh editor dan pengirim draf yang tertunda.
// Konteks disimpan per entri dan diperbarui tiap pemanggilan, sehingga label (bahasa) terbaru
// tetap terpakai walaupun penyimpannya dibuat lebih awal.
interface Entry {
  saver: WhiteboardSaver;
  ctx: SaverContext;
}
const cache = new WeakMap<LazyBreakerDb, Map<string, Entry>>();

const randomNonce = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12);

/** Scene yang disimpan penyimpan selalu berbentuk `Scene` dari core. */
const asScene = (value: unknown): Scene => value as Scene;

export function whiteboardSaver(ctx: SaverContext): WhiteboardSaver {
  let byUser = cache.get(ctx.db);
  if (!byUser) {
    byUser = new Map();
    cache.set(ctx.db, byUser);
  }
  const existing = byUser.get(ctx.userId);
  if (existing) {
    existing.ctx = ctx;
    return existing.saver;
  }
  const entry = { ctx } as Entry;
  entry.saver = createWhiteboardSaver({
    db: ctx.db,
    remote: ctx.remote,
    userId: () => ctx.userId,
    now: Date.now,
    newId,
    nonce: randomNonce,
    codec: {
      // Salinan di server tanpa dataURL gambar; gambar disimpan sendiri di Storage (06 §5).
      encode: (scene, meta) => encodeBlb(asScene(scene), meta, { stripDataUrls: true }),
      decode: (body) => decodeBlb(body).scene,
    },
    merge: (base, local, server) =>
      mergeScenes(base === null ? null : asScene(base), asScene(local), asScene(server)),
    conflictTitle: (title, nowMs) =>
      conflictCopyTitle(title, entry.ctx.conflictLabel(nowMs), { fallback: entry.ctx.untitled }),
    emptyScene,
    images: createWhiteboardImages({
      db: ctx.db,
      remote: ctx.remote,
      now: Date.now,
      newId,
      userId: () => ctx.userId,
    }),
    thumbnail: renderThumbnail,
    pushRows: () => entry.ctx.syncNow(),
  });
  byUser.set(ctx.userId, entry);
  return entry.saver;
}
