import { decodeDraftNote, encodeDraftNote, withoutFileData } from '@lazy-breaker/core';
import type { DraftRescue } from '@lazy-breaker/db';
import { rescueStore } from './rescue-store';

/** Catatan darurat isi papan tulis (About #197). */
export function draftRescue(userId: string): DraftRescue {
  const store = rescueStore('board', userId);
  return {
    write(id, note) {
      try {
        store.set(id, encodeDraftNote(note));
      } catch {
        // Penuh, hampir selalu karena gambar yang baru ditempel: selamatkan sisanya.
        const files = new Set(Object.keys(note.scene.files));
        try {
          store.set(id, encodeDraftNote({ ...note, scene: withoutFileData(note.scene, files) }));
        } catch (error) {
          console.error('Perubahan papan tidak sempat dicatat', error);
        }
      }
    },
    read(id) {
      const body = store.get(id);
      return body ? decodeDraftNote(body) : null;
    },
    remove: store.remove,
    ids: store.ids,
  };
}
