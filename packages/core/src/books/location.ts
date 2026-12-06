import { z } from 'zod';

/** Kotak highlight PDF dalam satuan halaman pada zoom 1 (lihat rects.ts). */
export interface HighlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Lokasi di dalam buku, disimpan sebagai teks di `reading_progress.location`
 * dan `book_annotations.location`:
 * - `page:N`: halaman PDF
 * - `epubcfi(...)`: posisi atau rentang EPUB, disimpan apa adanya
 * - `book`: catatan umum seluruh buku (pengganti `page_number = 0` di Insbook)
 * - JSON `{page, rects}`: highlight PDF
 */
export type BookLocation =
  | { kind: 'page'; page: number }
  | { kind: 'cfi'; cfi: string }
  | { kind: 'book' }
  | { kind: 'pdf-highlight'; page: number; rects: HighlightRect[] };

const pageNumber = z.number().int().positive();
const rectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().nonnegative(),
  height: z.number().nonnegative(),
});
const pdfHighlightSchema = z.object({ page: pageNumber, rects: z.array(rectSchema).min(1) });

const PAGE_PATTERN = /^page:([1-9]\d*)$/;
const CFI_PATTERN = /^epubcfi\(.+\)$/;

export function parseLocation(raw: string | null): BookLocation | null {
  if (raw === null) return null;
  if (raw === 'book') return { kind: 'book' };

  const page = PAGE_PATTERN.exec(raw);
  if (page?.[1]) return { kind: 'page', page: Number(page[1]) };

  if (CFI_PATTERN.test(raw)) return { kind: 'cfi', cfi: raw };

  if (raw.startsWith('{')) {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
    const parsed = pdfHighlightSchema.safeParse(data);
    return parsed.success ? { kind: 'pdf-highlight', ...parsed.data } : null;
  }
  return null;
}

export function formatLocation(location: BookLocation): string {
  switch (location.kind) {
    case 'book':
      return 'book';
    case 'cfi':
      return location.cfi;
    case 'page':
      if (!pageNumber.safeParse(location.page).success) {
        throw new RangeError(`Nomor halaman tidak valid: ${location.page}`);
      }
      return `page:${location.page}`;
    case 'pdf-highlight':
      return JSON.stringify(
        pdfHighlightSchema.parse({ page: location.page, rects: location.rects }),
      );
  }
}

/** Nomor halaman dari lokasi PDF (halaman atau highlight), selain itu null. */
export function locationPage(location: BookLocation | null): number | null {
  if (location?.kind === 'page' || location?.kind === 'pdf-highlight') return location.page;
  return null;
}
