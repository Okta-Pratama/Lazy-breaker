import { newId } from '@lazy-breaker/core';
import type { LazyBreakerDb, NotebookFileStorage } from '@lazy-breaker/db';
import { useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import { useOnline } from '@/shared/use-online';
import { usePagesRestored } from './page-rescue';

/** Cukup tajam untuk dicetak di folio, tanpa menyimpan foto kamera 5 MB utuh. */
const MAX_SIDE = 1400;

export async function shrinkImage(
  file: Blob,
): Promise<{ blob: Blob; width: number; height: number }> {
  const image = await createImageBitmap(file);
  const ratio = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung');
  // JPEG tidak punya transparansi: tanpa latar, bagian transparan menjadi hitam.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.85);
  });
  if (!blob) throw new Error('Gambar gagal diproses');
  return { blob, width, height };
}

/** Simpan gambar di perangkat; `uploadPendingImages` mengirimnya saat ada internet. */
export async function keepImage(
  db: LazyBreakerDb,
  book: { id: string; space_id: string },
  blob: Blob,
): Promise<string> {
  const path = `${book.space_id}/${book.id}/${newId(Date.now())}.jpg`;
  await db.notebook_files.put({ path, notebookId: book.id, blob, pending: 1 });
  return path;
}

/** Isi gambar dari perangkat, atau diunduh lalu disimpan untuk dibuka tanpa internet. */
export async function readImage(
  db: LazyBreakerDb,
  files: NotebookFileStorage,
  notebookId: string,
  path: string,
): Promise<Blob> {
  const cached = await db.notebook_files.get(path);
  if (cached) return cached.blob;
  const blob = await files.download(path);
  await db.notebook_files.put({ path, notebookId, blob, pending: 0 });
  return blob;
}

export async function uploadPendingImages(
  db: LazyBreakerDb,
  files: NotebookFileStorage,
): Promise<void> {
  for (const file of await db.notebook_files.where('pending').equals(1).toArray()) {
    // Server menolak gambar yang bukunya belum sampai; giliran berikutnya setelah sinkron.
    if ((await db.outbox.where('[table+rowId]').equals(['notebooks', file.notebookId]).count()) > 0)
      continue;
    await files.upload(file.path, file.blob);
    await db.notebook_files.update(file.path, { pending: 0 });
  }
}

/**
 * Yang berjalan walau tidak ada buku yang dibuka: mengirim gambar tertunda setiap kali sinkron
 * selesai, dan menggabungkan tulisan yang tertinggal saat aplikasinya ditutup.
 */
export function NotebookSync(): null {
  usePagesRestored();
  const { db, notebookFiles } = useData();
  const online = useOnline();
  const { state } = useSyncStatus();
  useEffect(() => {
    if (!online || state === 'syncing') return;
    uploadPendingImages(db, notebookFiles).catch((error: unknown) =>
      console.error('Gambar buku belum terkirim', error),
    );
  }, [db, notebookFiles, online, state]);
  return null;
}

/** URL gambar untuk ditampilkan. `null` = belum ada di perangkat dan tidak bisa diunduh. */
export function useNotebookImage(notebookId: string, path: string): string | null | undefined {
  const { db, notebookFiles } = useData();
  const online = useOnline();
  const [loaded, setLoaded] = useState<{ path: string; url: string | null }>();
  useEffect(() => {
    let url: string | null = null;
    let gone = false;
    readImage(db, notebookFiles, notebookId, path).then(
      (blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setLoaded({ path, url });
      },
      () => {
        if (!gone) setLoaded({ path, url: null });
      },
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // `online`: coba lagi begitu internet kembali.
  }, [db, notebookFiles, notebookId, path, online]);
  return loaded?.path === path ? loaded.url : undefined;
}
