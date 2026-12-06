import type { BookFileFormat } from '@lazy-breaker/core';

/** Metadata yang diekstrak di perangkat saat buku ditambahkan (07 §3.1). */
export interface BookMetadata {
  title: string | null;
  author: string | null;
  language: string | null;
  totalPages: number | null;
  /** Sampul siap unggah (JPEG/PNG/WebP), atau null. */
  cover: Blob | null;
}

export type ExtractMetadata = (file: Blob, format: BookFileFormat) => Promise<BookMetadata>;

/** Pustaka berat (pdf.js, fflate) dimuat hanya saat dibutuhkan. */
export const extractMetadata: ExtractMetadata = async (file, format) => {
  if (format === 'epub') {
    const { readEpubMetadata } = await import('./epub-metadata');
    return readEpubMetadata(new Uint8Array(await file.arrayBuffer()));
  }
  const { readPdfMetadata } = await import('./pdf-metadata');
  return readPdfMetadata(file);
};

/** Judul cadangan dari nama file: "atomic_habits-v2.pdf" → "atomic habits v2". */
export function titleFromFileName(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return base || name;
}
