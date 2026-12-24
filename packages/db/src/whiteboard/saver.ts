import type { LazyBreakerDb, WhiteboardDraft } from '../local/database';
import { hasPending } from '../local/outbox';
import {
  scenePath,
  WhiteboardRemoteError,
  type WhiteboardRemote,
  type WhiteboardRemoteErrorCode,
} from '../remote/whiteboard-remote';
import { createRepository } from '../repo/repository';
import type { RowOf } from '@lazy-breaker/core';

type BoardRow = RowOf<'whiteboards'>;

/** Path thumbnail baru per simpan (nama unik, sama seperti .blb). */
export const thumbnailPath = (userId: string, boardId: string, version: number, nonce: string) =>
  `${userId}/${boardId}/thumb-v${String(version)}-${nonce}.png`;

/** Hasil gabung per elemen: `conflicts` = id elemen yang berubah berbeda di dua tempat. */
export interface SceneMergeResult {
  scene: unknown;
  conflicts: readonly string[];
}

export interface WhiteboardSaverDeps {
  db: LazyBreakerDb;
  remote: WhiteboardRemote;
  userId: () => string;
  now: () => number;
  newId: (nowMs: number) => string;
  /** Bagian acak nama file .blb. */
  nonce: () => string;
  /** Format .blb (isi + metadata papan); implementasinya di core (Fase 5B). */
  codec: {
    encode(scene: unknown, meta: { title: string; template: string | null }): string;
    decode(body: string): unknown;
  };
  /** Gabung per elemen. `base` = isi server tempat draf berangkat, null bila tidak diketahui. */
  merge(base: unknown, local: unknown, server: unknown): SceneMergeResult;
  /** "Judul (salinan konflik, 7 Des 14.20)". */
  conflictTitle(title: string, nowMs: number): string;
  emptyScene(): unknown;
  /** Gambar di Storage (Fase 5D): diunggah sebelum .blb, dataURL diisi ulang saat memuat. */
  images?: {
    upload(board: BoardRow, scene: unknown): Promise<void>;
    hydrate(board: BoardRow, scene: unknown): Promise<unknown>;
  };
  /** PNG kecil untuk daftar whiteboard; null/error = simpan tanpa thumbnail baru. */
  thumbnail?: (scene: unknown) => Promise<Blob | null>;
  /**
   * Kirim antrean baris (sync) sekarang. Papan baru harus ada di server sebelum berkasnya:
   * tanpa ini berkasnya ditolak dan baru berhasil setelah sync berkala, puluhan detik kemudian.
   */
  pushRows?: () => Promise<unknown>;
  /** Isi papan sudah tersimpan di server (mis. gambar ulang sampul kartu). Tidak ditunggu. */
  onSaved?: (id: string) => void;
}

export type FlushResult =
  | { status: 'clean' }
  | { status: 'saved'; version: number }
  | { status: 'offline' }
  /** Papan belum ada di server (baris belum terkirim sync); coba lagi nanti. */
  | { status: 'pending' }
  | { status: 'conflict-copy'; copyId: string; version: number }
  | { status: 'failed'; code: WhiteboardRemoteErrorCode; message: string };

export interface WhiteboardSaver {
  /** Autosave lokal (tiap ±1,5 detik dari editor). Tidak menyentuh jaringan. */
  saveDraft(id: string, scene: unknown): Promise<void>;
  /** Kirim draf ke server. Aman dipanggil berulang; panggilan untuk papan sama diantrekan. */
  flush(id: string): Promise<FlushResult>;
  /** Isi untuk editor: draf → cache versi terkini → unduh .blb → isi kosong. */
  load(id: string): Promise<unknown>;
}

/** Simpan → konflik → gabung diulang paling banyak sekian kali sebelum menyerah sementara. */
const MAX_ATTEMPTS = 3;

function hasElements(scene: unknown): boolean {
  if (typeof scene !== 'object' || scene === null) return false;
  const elements = (scene as { elements?: unknown }).elements;
  return Array.isArray(elements) && elements.length > 0;
}

/**
 * Penyimpan isi whiteboard (About #79). Analoginya di Laravel: draf = form yang di-autosave ke
 * session, `flush` = submit dengan optimistic locking (kolom version) ke server; bila versi
 * server sudah maju, isi digabung per elemen, dan hanya bila elemen yang sama bentrok
 * draf disimpan sebagai papan salinan, jadi tidak ada coretan yang hilang.
 */
export function createWhiteboardSaver(deps: WhiteboardSaverDeps): WhiteboardSaver {
  const { db, remote } = deps;
  const boards = createRepository(db, 'whiteboards', deps);
  const inFlight = new Map<string, Promise<FlushResult>>();

  /** Hapus file yang tidak lagi ditunjuk server; gagal hapus hanya menyisakan sampah. */
  async function removeQuietly(paths: (string | null | undefined)[]) {
    const list = paths.filter((p): p is string => typeof p === 'string');
    try {
      await remote.removeScenes(list);
    } catch {
      // Dibiarkan: file yatim tidak memengaruhi isi papan.
    }
  }

  async function serverScene(path: string | null, legacy: unknown): Promise<unknown> {
    if (path) return deps.codec.decode(await remote.downloadScene(path));
    return hasElements(legacy) ? legacy : deps.emptyScene();
  }

  async function markSaved(
    id: string,
    draft: WhiteboardDraft,
    version: number,
    path: string,
    thumb: string | null,
  ): Promise<string[]> {
    const previous = await db.transaction(
      'rw',
      [db.rows('whiteboards'), db.whiteboard_scene_cache, db.whiteboard_drafts],
      async () => {
        const row = await db.rows('whiteboards').get(id);
        const before =
          (await db.whiteboard_scene_cache.get(id))?.scenePath ?? row?.scene_path ?? null;
        const oldThumb = thumb ? (row?.thumbnail_path ?? null) : null;
        // Langsung ke Dexie, bukan lewat outbox: server sudah memegang nilai ini.
        await db
          .rows('whiteboards')
          .update(id, { version, scene_path: path, ...(thumb ? { thumbnail_path: thumb } : {}) });
        await db.whiteboard_scene_cache.put({ id, version, scenePath: path, scene: draft.scene });
        const current = await db.whiteboard_drafts.get(id);
        if (current?.revision === draft.revision) {
          await db.whiteboard_drafts.delete(id);
        } else if (current) {
          // Disunting lagi selama menyimpan: sisa perubahan berangkat dari versi baru.
          await db.whiteboard_drafts.put({ ...current, baseVersion: version });
        }
        return [before, oldThumb];
      },
    );
    return previous.filter((p): p is string => p !== null && p !== path && p !== thumb);
  }

  /** Versi server sudah maju. 'retry' = draf sudah digabung & siap disimpan ulang. */
  async function resolveConflict(
    id: string,
    draft: WhiteboardDraft,
  ): Promise<FlushResult | 'retry'> {
    const meta = await remote.fetchMeta(id);
    if (!meta) return { status: 'pending' };
    const server = await serverScene(meta.scenePath, meta.legacyScene);
    const cache = await db.whiteboard_scene_cache.get(id);
    const base = cache?.version === draft.baseVersion ? cache.scene : null;
    const merged = deps.merge(base, draft.scene, server);
    const serverCache = { id, version: meta.version, scenePath: meta.scenePath, scene: server };

    if (merged.conflicts.length === 0) {
      await db.transaction('rw', [db.whiteboard_drafts, db.whiteboard_scene_cache], async () => {
        await db.whiteboard_scene_cache.put(serverCache);
        const current = await db.whiteboard_drafts.get(id);
        // Draf berubah selama menggabung: biarkan; percobaan berikutnya menggabung ulang.
        if (current?.revision === draft.revision) {
          await db.whiteboard_drafts.put({
            ...current,
            scene: merged.scene,
            baseVersion: meta.version,
          });
        }
      });
      return 'retry';
    }

    const original = await boards.get(id);
    if (!original) return { status: 'pending' };
    const nowMs = deps.now();
    const copy = await boards.create({
      space_id: original.space_id,
      title: deps.conflictTitle(original.title, nowMs),
      scene: { elements: [], appState: {} },
      scene_path: null,
      thumbnail_path: null,
      template: original.template,
      version: 1,
      is_pinned: false,
      lock_user_id: null,
      lock_expires_at: null,
    });
    await db.transaction(
      'rw',
      [db.rows('whiteboards'), db.whiteboard_scene_cache, db.whiteboard_drafts],
      async () => {
        const current = (await db.whiteboard_drafts.get(id)) ?? draft;
        await db.whiteboard_drafts.put({
          id: copy.id,
          scene: current.scene,
          baseVersion: 1,
          revision: 1,
          updatedAt: new Date(nowMs).toISOString(),
        });
        await db.whiteboard_drafts.delete(id);
        await db.whiteboard_scene_cache.put(serverCache);
        await db
          .rows('whiteboards')
          .update(id, { version: meta.version, scene_path: meta.scenePath });
      },
    );
    return { status: 'conflict-copy', copyId: copy.id, version: meta.version };
  }

  /** Thumbnail gagal dibuat tidak menghalangi simpan; gagal unggah (offline) tetap dilempar. */
  async function uploadThumbnail(id: string, draft: WhiteboardDraft): Promise<string | null> {
    if (!deps.thumbnail) return null;
    let blob: Blob | null;
    try {
      blob = await deps.thumbnail(draft.scene);
    } catch {
      blob = null;
    }
    if (!blob) return null;
    const path = thumbnailPath(deps.userId(), id, draft.baseVersion + 1, deps.nonce());
    await remote.uploadFile(path, blob, 'image/png');
    return path;
  }

  /** Belum pernah tersimpan di server dan barisnya masih antre. */
  async function isUnsent(row: BoardRow) {
    return row.version === 1 && row.scene_path === null && hasPending(db, 'whiteboards', row.id);
  }

  async function flushNow(id: string): Promise<FlushResult> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const draft = await db.whiteboard_drafts.get(id);
      if (!draft) return { status: 'clean' };
      const row = await boards.get(id);
      if (!row) return { status: 'pending' };
      if (attempt === 0 && deps.pushRows && (await isUnsent(row))) await deps.pushRows();

      const path = scenePath(deps.userId(), id, draft.baseVersion + 1, deps.nonce());
      let uploaded = false;
      let thumb: string | null = null;
      try {
        await deps.images?.upload(row, draft.scene);
        thumb = await uploadThumbnail(id, draft);
        await remote.uploadScene(
          path,
          deps.codec.encode(draft.scene, { title: row.title, template: row.template }),
        );
        uploaded = true;
        const version = await remote.save({
          id,
          scenePath: path,
          baseVersion: draft.baseVersion,
          thumbnailPath: thumb,
        });
        const previous = await markSaved(id, draft, version, path, thumb);
        if (previous.length > 0) await removeQuietly(previous);
        deps.onSaved?.(id);
        return { status: 'saved', version };
      } catch (error) {
        if (uploaded || thumb) await removeQuietly([uploaded ? path : null, thumb]);
        if (!(error instanceof WhiteboardRemoteError)) throw error;
        if (error.code === 'offline') return { status: 'offline' };
        if (error.code === 'not-found') return { status: 'pending' };
        if (error.code !== 'conflict') {
          return { status: 'failed', code: error.code, message: error.message };
        }
      }

      try {
        const resolved = await resolveConflict(id, draft);
        if (resolved !== 'retry') return resolved;
      } catch (error) {
        if (error instanceof WhiteboardRemoteError && error.code === 'offline') {
          return { status: 'offline' };
        }
        throw error;
      }
    }
    // Server terus berubah selama kita menggabung; draf tetap aman, coba di simpan berikutnya.
    return { status: 'pending' };
  }

  return {
    async saveDraft(id, scene) {
      await db.transaction('rw', [db.whiteboard_drafts, db.rows('whiteboards')], async () => {
        const current = await db.whiteboard_drafts.get(id);
        const baseVersion = current?.baseVersion ?? (await db.rows('whiteboards').get(id))?.version;
        if (baseVersion === undefined) throw new Error(`whiteboard ${id} tidak ditemukan`);
        await db.whiteboard_drafts.put({
          id,
          scene,
          baseVersion,
          revision: (current?.revision ?? 0) + 1,
          updatedAt: new Date(deps.now()).toISOString(),
        });
      });
    },

    flush(id) {
      const previous = inFlight.get(id) ?? Promise.resolve();
      const next = previous.then(
        () => flushNow(id),
        () => flushNow(id),
      );
      inFlight.set(id, next);
      const cleanup = () => {
        if (inFlight.get(id) === next) inFlight.delete(id);
      };
      next.then(cleanup, cleanup);
      return next;
    },

    async load(id) {
      const scene = await loadRaw(id);
      const row = await db.rows('whiteboards').get(id);
      return row && deps.images ? deps.images.hydrate(row, scene) : scene;
    },
  };

  async function loadRaw(id: string): Promise<unknown> {
    const draft = await db.whiteboard_drafts.get(id);
    if (draft) return draft.scene;
    const row = await db.rows('whiteboards').get(id);
    const cache = await db.whiteboard_scene_cache.get(id);
    if (!row) return cache?.scene ?? deps.emptyScene();
    if (cache && cache.version === row.version) return cache.scene;
    if (!row.scene_path) {
      return hasElements(row.scene) ? row.scene : (cache?.scene ?? deps.emptyScene());
    }
    try {
      const scene = deps.codec.decode(await remote.downloadScene(row.scene_path));
      await db.whiteboard_scene_cache.put({
        id,
        version: row.version,
        scenePath: row.scene_path,
        scene,
      });
      return scene;
    } catch (error) {
      // Offline: isi terakhir yang diketahui lebih baik daripada papan kosong.
      if (cache && error instanceof WhiteboardRemoteError) return cache.scene;
      throw error;
    }
  }
}
