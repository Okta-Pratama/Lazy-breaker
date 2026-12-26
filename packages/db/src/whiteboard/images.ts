import {
  effectFiles,
  filesMissingData,
  filesToUpload,
  storageFileName,
  type RowOf,
  type Scene,
  type SceneFile,
} from '@lazy-breaker/core';
import type { LazyBreakerDb } from '../local/database';
import { WhiteboardRemoteError, type WhiteboardRemote } from '../remote/whiteboard-remote';
import { createRepository, type RepositoryDeps } from '../repo/repository';

type BoardRow = RowOf<'whiteboards'>;

/** Path gambar di Storage: folder pengunggahnya, karena Storage menolak menulis di folder lain (06 §5). */
export const imagePath = (uploaderId: string, boardId: string, fileId: string, mimeType: string) =>
  `${uploaderId}/${boardId}/${storageFileName(fileId, mimeType)}`;

const cacheKey = (boardId: string, fileId: string) => `${boardId}:${fileId}`;

export async function dataUrlToBlob(dataURL: string): Promise<Blob> {
  return (await fetch(dataURL)).blob();
}

export async function blobToDataUrl(blob: Blob, mimeType: string): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  // Per potongan supaya String.fromCharCode tidak melewati batas argumen.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

export interface WhiteboardImages {
  /**
   * Unggah gambar yang belum ada di Storage, catat di `whiteboard_files`, dan simpan salinan
   * offline. Error jaringan dilempar (penyimpan menganggapnya offline).
   */
  upload(board: BoardRow, scene: Scene): Promise<void>;
  /** Isi dataURL gambar dari cache offline, lalu dari Storage. Gagal unduh = dibiarkan kosong. */
  hydrate(board: Pick<BoardRow, 'id' | 'user_id'>, scene: Scene): Promise<Scene>;
}

/**
 * Gambar whiteboard (06 §5): `.blb` di server tidak membawa dataURL, jadi gambar disimpan
 * sendiri per file. Analoginya di Laravel: lampiran disimpan di disk (Storage), tabel
 * `whiteboard_files` hanya mencatat path-nya.
 */
export function createWhiteboardImages(
  deps: RepositoryDeps & { db: LazyBreakerDb; remote: WhiteboardRemote },
): WhiteboardImages {
  const { db, remote } = deps;
  const files = createRepository(db, 'whiteboard_files', deps);

  async function cache(boardId: string, file: SceneFile & { dataURL: string }) {
    await db.whiteboard_file_cache.put({
      key: cacheKey(boardId, file.id),
      whiteboardId: boardId,
      fileId: file.id,
      mimeType: file.mimeType,
      dataURL: file.dataURL,
      cachedAt: new Date(deps.now()).toISOString(),
    });
  }

  return {
    async upload(board, scene) {
      const recorded = await files.list((f) => f.whiteboard_id === board.id);
      const plan = filesToUpload(scene, new Set(recorded.map((f) => f.excalidraw_file_id)));
      for (const file of plan.upload) {
        const dataURL = file.dataURL ?? '';
        const blob = await dataUrlToBlob(dataURL);
        const path = imagePath(deps.userId(), board.id, file.id, file.mimeType);
        await remote.uploadFile(path, blob, file.mimeType);
        await files.create({
          space_id: board.space_id,
          whiteboard_id: board.id,
          excalidraw_file_id: file.id,
          storage_path: path,
          mime_type: file.mimeType,
          size_bytes: blob.size,
        });
        await cache(board.id, { ...file, dataURL });
      }
    },

    async hydrate(board, stored) {
      const scene = { ...stored, files: { ...stored.files, ...effectFiles(stored.elements) } };
      const missing = filesMissingData(scene);
      if (missing.length === 0) return scene;
      const filled: Record<string, SceneFile> = { ...scene.files };
      for (const fileId of missing) {
        const cached = await db.whiteboard_file_cache.get(cacheKey(board.id, fileId));
        if (cached) {
          filled[fileId] = {
            ...(filled[fileId] ?? { id: fileId, created: 0 }),
            mimeType: cached.mimeType,
            dataURL: cached.dataURL,
          };
          continue;
        }
        const meta = filled[fileId];
        if (!meta) continue;
        // Baris whiteboard_files mungkin belum tertarik sync; path-nya bisa dihitung ulang.
        const row = (await files.list((f) => f.whiteboard_id === board.id)).find(
          (f) => f.excalidraw_file_id === fileId,
        );
        const path = row?.storage_path ?? imagePath(board.user_id, board.id, fileId, meta.mimeType);
        try {
          const dataURL = await blobToDataUrl(await remote.downloadFile(path), meta.mimeType);
          filled[fileId] = { ...meta, dataURL };
          await cache(board.id, { ...meta, dataURL });
        } catch (error) {
          // Offline / belum terunggah dari perangkat lain: Excalidraw menampilkan kotak kosong.
          if (!(error instanceof WhiteboardRemoteError)) throw error;
        }
      }
      return { ...scene, files: filled };
    },
  };
}
