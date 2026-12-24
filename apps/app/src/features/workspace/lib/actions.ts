import type { TemplateId } from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository, WhiteboardRemote } from '@lazy-breaker/db';
import type { WhiteboardRow } from './hooks';

export type WhiteboardSort = 'updated' | 'title' | 'created';

/** Disematkan di atas, lalu sesuai urutan pilihan. */
export function sortWhiteboards(rows: WhiteboardRow[], sort: WhiteboardSort, locale: string) {
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  return [...rows].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    if (sort === 'title') return collator.compare(a.title, b.title);
    const key = sort === 'created' ? 'created_at' : 'updated_at';
    return b[key].localeCompare(a[key]);
  });
}

export function filterWhiteboards(rows: WhiteboardRow[], query: string, locale: string) {
  const q = query.trim().toLocaleLowerCase(locale);
  return q ? rows.filter((r) => r.title.toLocaleLowerCase(locale).includes(q)) : rows;
}

export const TITLE_MAX = 120;

/**
 * Papan baru di Ruang Pribadi. Isi template dibuat editor saat papan pertama kali dibuka,
 * karena butuh `convertToExcalidrawElements` (bundel Excalidraw hanya dimuat di editor).
 */
export function createWhiteboard(
  repo: Repository<'whiteboards'>,
  input: { title: string; template: TemplateId; spaceId: string },
): Promise<WhiteboardRow> {
  return repo.create({
    space_id: input.spaceId,
    title: input.title.trim().slice(0, TITLE_MAX),
    scene: { elements: [], appState: {} },
    scene_path: null,
    thumbnail_path: null,
    template: input.template,
    version: 1,
    is_pinned: false,
    lock_user_id: null,
    lock_expires_at: null,
  });
}

/**
 * Setelah papan dihapus: buang draf & cache lokal (termasuk gambar), lalu file .blb, thumbnail,
 * dan gambar di server bila online. Gagal atau aplikasi keburu ditutup hanya menyisakan file
 * yatim, yang dibersihkan Edge Function `storage-cleanup`.
 */
export async function purgeWhiteboardFiles(
  db: LazyBreakerDb,
  remote: WhiteboardRemote,
  row: WhiteboardRow,
): Promise<void> {
  // Path gambar dibuat per papan, jadi aman dihapus bersama papannya.
  const images = await db
    .rows('whiteboard_files')
    .where('space_id')
    .equals(row.space_id)
    .filter((file) => file.whiteboard_id === row.id)
    .toArray();
  const frames = await db.rows('whiteboard_frames').where('whiteboard_id').equals(row.id).toArray();
  await db.transaction(
    'rw',
    [
      db.whiteboard_drafts,
      db.whiteboard_scene_cache,
      db.whiteboard_file_cache,
      db.whiteboard_frame_cache,
    ],
    async () => {
      await db.whiteboard_drafts.delete(row.id);
      await db.whiteboard_scene_cache.delete(row.id);
      await db.whiteboard_file_cache.where('whiteboardId').equals(row.id).delete();
      await db.whiteboard_frame_cache
        .where('frameId')
        .anyOf(frames.map((f) => f.id))
        .delete();
    },
  );
  const paths = [
    row.scene_path,
    row.thumbnail_path,
    ...images.map((file) => file.storage_path),
    ...frames.flatMap((f) => [f.image_path, f.image_dark_path]),
  ].filter((p): p is string => p !== null);
  try {
    await remote.removeScenes(paths);
  } catch {
    // Offline: file tetap di Storage; tidak ditunjuk baris mana pun.
  }
}
