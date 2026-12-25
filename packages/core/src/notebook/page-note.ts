import { z } from 'zod';
import { notebookPagesRowSchema } from '../schemas/tables';

/**
 * Catatan darurat: isi halaman yang belum sempat tersimpan saat bukunya ditutup atau dimuat ulang.
 * Disimpan sebagai teks, sama seperti papan tulis, karena hanya penyimpanan teks peramban yang
 * selesai menulis sebelum halaman mati (About #197).
 */
const noteSchema = z.object({
  boxes: notebookPagesRowSchema.shape.content.shape.boxes,
  patch: notebookPagesRowSchema.pick({ title: true, chapter: true, position: true }).partial(),
});
export type PageNote = z.infer<typeof noteSchema>;

export function encodePageNote(note: PageNote): string {
  return JSON.stringify(note);
}

/** `null` bila rusak atau terpotong. */
export function decodePageNote(body: string): PageNote | null {
  try {
    return noteSchema.parse(JSON.parse(body));
  } catch {
    return null;
  }
}
