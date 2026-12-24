import type { FrameInfo, RowOf } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '../local/database';
import type { WhiteboardRemote } from '../remote/whiteboard-remote';
import { createRepository, type RepositoryDeps } from '../repo/repository';

type FrameRow = RowOf<'whiteboard_frames'>;
export type FrameTheme = 'light' | 'dark';

export const frameCacheKey = (frameId: string, theme: FrameTheme) => `${frameId}:${theme}`;

/** Nama unik tiap gambar: perangkat lain masih menampilkan yang lama sampai barisnya tersinkron. */
export const frameImagePath = (userId: string, boardId: string, nonce: string) =>
  `${userId}/${boardId}/frame-${nonce}.png`;

export interface WhiteboardFramesDeps extends RepositoryDeps {
  db: LazyBreakerDb;
  remote: Pick<WhiteboardRemote, 'uploadFile' | 'downloadFile' | 'removeScenes'>;
  nonce: () => string;
  /** null = bingkainya tidak ada lagi di papan. */
  inspect(scene: unknown, elementId: string): FrameInfo | null;
  render(scene: unknown, elementId: string, theme: FrameTheme): Promise<Blob>;
  /** Isi papan lengkap dengan gambarnya. */
  loadScene(boardId: string): Promise<unknown>;
}

export interface WhiteboardFrames {
  /** Pakai satu bingkai untuk kartu: catat barisnya, lalu gambar. Offline = gambarnya menyusul. */
  attach(boardId: string, elementId: string): Promise<FrameRow | null>;
  /**
   * Gambar ulang bingkai yang dipakai kartu dan isinya berubah. Aman dipanggil berulang.
   * `true` = ada baris yang berubah dan perlu dikirim.
   */
  refresh(boardId: string): Promise<boolean>;
  /** Gambar untuk ditampilkan: salinan di perangkat, atau diunduh lalu disimpan. */
  image(row: FrameRow, theme: FrameTheme): Promise<Blob | null>;
}

/**
 * Gambar bingkai papan tulis untuk sampul kartu (About #176). Analoginya di Laravel: job yang
 * membuat ulang thumbnail setelah sebuah model disimpan, tetapi hanya bila isinya berubah.
 */
export function createWhiteboardFrames(deps: WhiteboardFramesDeps): WhiteboardFrames {
  const { db, remote } = deps;
  const frames = createRepository(db, 'whiteboard_frames', deps);
  const queue = new Map<string, Promise<unknown>>();

  /** Per papan berurutan: simpan beruntun tidak boleh saling menimpa gambar. */
  function inOrder<T>(boardId: string, work: () => Promise<T>): Promise<T> {
    const next = (queue.get(boardId) ?? Promise.resolve()).then(work, work);
    queue.set(boardId, next);
    const cleanup = () => {
      if (queue.get(boardId) === next) queue.delete(boardId);
    };
    next.then(cleanup, cleanup);
    return next;
  }

  async function draw(row: FrameRow, info: FrameInfo, scene: unknown, sceneVersion: number) {
    const paths: Record<FrameTheme, string> = { light: '', dark: '' };
    const blobs: [FrameTheme, Blob][] = [];
    for (const theme of ['light', 'dark'] as const) {
      const blob = await deps.render(scene, row.element_id, theme);
      blobs.push([theme, blob]);
      await db.whiteboard_frame_cache.put({
        key: frameCacheKey(row.id, theme),
        frameId: row.id,
        hash: info.hash,
        sceneVersion,
        blob,
      });
    }
    for (const [theme, blob] of blobs) {
      paths[theme] = frameImagePath(deps.userId(), row.whiteboard_id, deps.nonce());
      await remote.uploadFile(paths[theme], blob, 'image/png');
    }
    const saved = await frames.update(row.id, {
      name: info.name,
      width: info.width,
      height: info.height,
      image_path: paths.light,
      image_dark_path: paths.dark,
      content_hash: info.hash,
      scene_version: sceneVersion,
      removed_at: null,
    });
    try {
      await remote.removeScenes(
        [row.image_path, row.image_dark_path].filter((p): p is string => p !== null),
      );
    } catch {
      // Gambar lama yang tertinggal dibersihkan pembersih file yatim.
    }
    return saved;
  }

  async function usedFrames(boardId: string): Promise<FrameRow[]> {
    const rows = await frames.list((f) => f.whiteboard_id === boardId);
    if (rows.length === 0) return [];
    const spaceId = rows[0]?.space_id ?? '';
    const used = new Set(
      (await db.rows('cards').where('space_id').equals(spaceId).toArray())
        .filter((c) => c.deleted_at === null)
        .map((c) => c.linked_whiteboard_frame_id),
    );
    return rows.filter((f) => used.has(f.id));
  }

  return {
    attach: (boardId, elementId) =>
      inOrder(boardId, async () => {
        const board = await db.rows('whiteboards').get(boardId);
        if (!board || board.deleted_at !== null) return null;
        const scene = await deps.loadScene(boardId);
        const info = deps.inspect(scene, elementId);
        if (!info) return null;
        const existing = (
          await frames.list((f) => f.whiteboard_id === boardId && f.element_id === elementId)
        )[0];
        if (existing?.image_path && existing.content_hash === info.hash && !existing.removed_at) {
          return existing;
        }
        const row =
          existing ??
          (await frames.create({
            space_id: board.space_id,
            whiteboard_id: boardId,
            element_id: elementId,
            name: info.name,
            width: info.width,
            height: info.height,
            image_path: null,
            image_dark_path: null,
            content_hash: '',
            scene_version: 0,
            removed_at: null,
          }));
        const version = (await db.whiteboard_drafts.get(boardId))?.baseVersion ?? board.version;
        try {
          return await draw(row, info, scene, version);
        } catch (error) {
          // Kartunya tetap bisa disimpan; gambarnya dicoba lagi oleh `refresh`.
          console.error('Gambar bingkai belum terkirim', error);
          return row;
        }
      }),

    refresh: (boardId) =>
      inOrder(boardId, async () => {
        const rows = await usedFrames(boardId);
        if (rows.length === 0) return false;
        const board = await db.rows('whiteboards').get(boardId);
        const cache = await db.whiteboard_scene_cache.get(boardId);
        // Hanya dari isi yang sama dengan server: perangkat yang tertinggal tidak menimpa gambar baru.
        if (!board || cache?.version !== board.version) return false;
        let changed = false;
        let scene: unknown;
        for (const row of rows) {
          if (cache.version <= row.scene_version) continue;
          const info = deps.inspect(cache.scene, row.element_id);
          if (!info) {
            if (!row.removed_at) {
              await frames.update(row.id, { removed_at: new Date(deps.now()).toISOString() });
              changed = true;
            }
            continue;
          }
          if (row.image_path && info.hash === row.content_hash) {
            if (row.removed_at || row.name !== info.name) {
              await frames.update(row.id, { removed_at: null, name: info.name });
              changed = true;
            }
            continue;
          }
          // Isi berisi gambar unggahan perlu dilengkapi dulu; dimuat sekali untuk semua bingkai.
          scene ??= await deps.loadScene(boardId);
          const current = deps.inspect(scene, row.element_id);
          // Ada draf yang lebih baru: digambar setelah draf itu tersimpan.
          if (current?.hash !== info.hash) continue;
          await draw(row, info, scene, cache.version);
          changed = true;
        }
        return changed;
      }),

    async image(row, theme) {
      const key = frameCacheKey(row.id, theme);
      const cached = await db.whiteboard_frame_cache.get(key);
      // Lebih baru dari server = baru digambar di sini dan belum terkirim.
      const fresh =
        cached && (cached.hash === row.content_hash || cached.sceneVersion > row.scene_version);
      const path = theme === 'dark' ? row.image_dark_path : row.image_path;
      if (fresh || !path) return cached?.blob ?? null;
      try {
        const blob = await remote.downloadFile(path);
        await db.whiteboard_frame_cache.put({
          key,
          frameId: row.id,
          hash: row.content_hash,
          sceneVersion: row.scene_version,
          blob,
        });
        return blob;
      } catch {
        // Offline: gambar lama lebih berguna daripada kartu tanpa sampul.
        return cached?.blob ?? null;
      }
    },
  };
}
