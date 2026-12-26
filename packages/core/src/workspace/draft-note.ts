import { z } from 'zod';
import { excalidrawFile, readBlb, type Scene } from './blb';

/**
 * Catatan darurat: isi papan yang belum sempat jadi draf saat halamannya ditutup atau dimuat
 * ulang (About #197). Disimpan sebagai teks karena hanya penyimpanan teks peramban yang selesai
 * menulis sebelum halaman mati.
 */
export interface DraftNote {
  scene: Scene;
  /** Versi server tempat perubahannya berangkat, sama seperti di draf. */
  baseVersion: number;
  /** Waktu draf (`updatedAt`) yang isinya sudah termasuk di sini; draf lain harus digabung. */
  drafts: string[];
}

const noteSchema = z.object({
  baseVersion: z.number().int().min(1),
  drafts: z.array(z.string()),
  board: z.unknown(),
});

export function encodeDraftNote({ scene, baseVersion, drafts }: DraftNote): string {
  return JSON.stringify({ baseVersion, drafts, board: excalidrawFile(scene) });
}

/** `null` bila rusak atau terpotong: papannya tetap harus bisa dibuka. */
export function decodeDraftNote(body: string): DraftNote | null {
  try {
    const { baseVersion, drafts, board } = noteSchema.parse(JSON.parse(body));
    return { scene: readBlb(board).scene, baseVersion, drafts };
  } catch {
    return null;
  }
}
