import { decodeDraftNote, encodeDraftNote, withoutFileData } from '@lazy-breaker/core';
import type { DraftRescue } from '@lazy-breaker/db';
import { browserStorage } from '@/shared/browser-storage';

/**
 * Catatan darurat isi papan di `localStorage` (About #197): satu-satunya penyimpanan peramban
 * yang selesai menulis sebelum halaman mati. Biasanya hanya ada sepersekian detik, sampai isinya
 * tersimpan sebagai draf.
 */
const PREFIX = 'lb:board-draft:';

export function draftRescue(
  userId: string,
  storage: Storage | null = browserStorage(),
): DraftRescue {
  const prefix = `${PREFIX}${userId}:`;
  return {
    write(id, note) {
      try {
        storage?.setItem(prefix + id, encodeDraftNote(note));
      } catch {
        // Penuh, hampir selalu karena gambar yang baru ditempel: selamatkan sisanya.
        const files = new Set(Object.keys(note.scene.files));
        try {
          storage?.setItem(
            prefix + id,
            encodeDraftNote({ ...note, scene: withoutFileData(note.scene, files) }),
          );
        } catch (error) {
          console.error('Perubahan papan tidak sempat dicatat', error);
        }
      }
    },
    read(id) {
      const body = storage?.getItem(prefix + id);
      return body ? decodeDraftNote(body) : null;
    },
    remove(id) {
      storage?.removeItem(prefix + id);
    },
    ids: () => keys(storage, prefix).map((key) => key.slice(prefix.length)),
  };
}

/** Hapus catatan semua akun di perangkat ini; isinya milik pribadi, sama seperti database lokal. */
export function clearDraftRescue(storage: Storage | null = browserStorage()): void {
  for (const key of keys(storage, PREFIX)) storage?.removeItem(key);
}

const keys = (storage: Storage | null, prefix: string) =>
  Object.keys(storage ?? {}).filter((key) => key.startsWith(prefix));
