import type { RowOf } from '@lazy-breaker/core';
import { useLiveRows, type NotebookFileStorage } from '@lazy-breaker/db';
import { createContext, useContext, useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';

type Attachment = RowOf<'card_attachments'>;
type ImageFile = Attachment & { file_path: string };

const IMAGE = /^image\/(png|jpeg|webp|gif)$/;
export const isImageFile = (item: Attachment): item is ImageFile =>
  item.file_path !== null && item.mime_type !== null && IMAGE.test(item.mime_type);

export interface CardFiles {
  count: number;
  /** Gambar pertama, menjadi sampul kartu di papan (About #250). */
  cover: string | null;
}

/** Lampiran semua kartu di satu ruang, dikumpulkan sekali supaya tiap kartu tidak membaca sendiri. */
export function useSpaceCardFiles(spaceId: string | undefined): ReadonlyMap<string, CardFiles> {
  const { db } = useData();
  return (
    useLiveRows(async () => {
      const files = new Map<string, CardFiles>();
      if (!spaceId) return files;
      const rows = await db.rows('card_attachments').where('space_id').equals(spaceId).toArray();
      rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
      for (const row of rows) {
        if (row.deleted_at !== null) continue;
        const before = files.get(row.card_id) ?? { count: 0, cover: null };
        files.set(row.card_id, {
          count: before.count + 1,
          cover: before.cover ?? (isImageFile(row) ? row.file_path : null),
        });
      }
      return files;
    }, [db, spaceId]) ?? EMPTY
  );
}
const EMPTY: ReadonlyMap<string, CardFiles> = new Map();

export const CardFilesContext = createContext<ReadonlyMap<string, CardFiles>>(EMPTY);
export const useCardFiles = (cardId: string): CardFiles | undefined =>
  useContext(CardFilesContext).get(cardId);

const THUMB_WIDTH = 640;
/** Foto HP bisa 10 MB; yang disimpan di memori hanya versi kecilnya. */
async function thumbnail(blob: Blob): Promise<Blob> {
  if (typeof createImageBitmap === 'undefined') return blob;
  const image = await createImageBitmap(blob);
  const scale = Math.min(1, THUMB_WIDTH / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve) => canvas.toBlob((small) => resolve(small ?? blob), 'image/webp'));
}

/** Namanya acak dan isinya tidak pernah berubah, jadi cukup diunduh sekali selama aplikasi terbuka. */
const loaded = new Map<string, Promise<Blob>>();
function loadThumbnail(files: NotebookFileStorage, path: string): Promise<Blob> {
  const known = loaded.get(path);
  if (known) return known;
  const loading = files.download(path).then(thumbnail);
  loaded.set(path, loading);
  // Gagal karena internet: dicoba lagi saat gambarnya tampil berikutnya.
  loading.catch(() => loaded.delete(path));
  return loading;
}

/** Alamat gambar kecil sebuah lampiran; `null` selama belum ada atau tidak bisa diunduh. */
export function useAttachmentImage(path: string | null): string | null {
  const { cardFiles } = useData();
  const [image, setImage] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    if (path === null) return;
    let url: string | null = null;
    let gone = false;
    loadThumbnail(cardFiles, path).then(
      (blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setImage({ path, url });
      },
      () => undefined,
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [cardFiles, path]);
  return image !== null && image.path === path ? image.url : null;
}
