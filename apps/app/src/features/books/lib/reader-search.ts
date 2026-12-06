import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { SearchOptions, View } from '@/vendor/foliate-js/view.js';

export interface SearchHit {
  key: string;
  /** "Halaman 12" (PDF) atau judul bab (EPUB). */
  label: string;
  before: string;
  match: string;
  after: string;
  /** Lokasi tujuan saat hasil diketuk (`page:N` atau CFI). */
  target: string;
}

/**
 * Mesin pencari milik reader. `onProgress` menerima 0–1; berhenti jika `isCancelled()`
 * (pencarian baru dimulai atau reader ditutup).
 */
export type SearchEngine = (
  query: string,
  onProgress: (fraction: number) => void,
  isCancelled: () => boolean,
) => Promise<SearchHit[]>;

const MAX_HITS = 200;
const CONTEXT = 40;

/** Teks satu halaman, disatukan dan dirapikan spasinya agar kata yang terpotong span tetap ketemu. */
async function pageText(pdf: PDFDocumentProxy, pageNumber: number): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const content = await page.getTextContent();
  return content.items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ');
}

/**
 * Pencarian PDF: halaman demi halaman, satu hasil per halaman. Teks halaman disimpan di memori
 * selama reader terbuka supaya pencarian kedua cepat.
 */
export function createPdfSearch(
  pdf: PDFDocumentProxy,
  pageLabel: (page: number) => string,
): SearchEngine {
  const cache = new Map<number, string>();
  return async (query, onProgress, isCancelled) => {
    const needle = query.toLocaleLowerCase('id');
    const hits: SearchHit[] = [];
    for (let n = 1; n <= pdf.numPages && hits.length < MAX_HITS; n += 1) {
      let text = cache.get(n);
      if (text === undefined) {
        text = await pageText(pdf, n).catch(() => '');
        cache.set(n, text);
      }
      if (isCancelled()) return hits;
      const index = text.toLocaleLowerCase('id').indexOf(needle);
      if (index >= 0) {
        hits.push({
          key: `page:${String(n)}`,
          label: pageLabel(n),
          before: text.slice(Math.max(0, index - CONTEXT), index),
          match: text.slice(index, index + needle.length),
          after: text.slice(index + needle.length, index + needle.length + CONTEXT * 2),
          target: `page:${String(n)}`,
        });
      }
      if (n % 10 === 0) onProgress(n / pdf.numPages);
    }
    return hits;
  };
}

/**
 * Pencarian EPUB lewat `view.search` foliate-js (per bab, sadar diakritik). Hasil yang ditemukan
 * juga diberi garis tepi di halaman oleh foliate; pencarian berikutnya menghapusnya.
 */
export function createEpubSearch(
  view: View,
  fallbackLabel: string,
  marker: Pick<SearchOptions, 'draw' | 'drawOptions'> = {},
): SearchEngine {
  return async (query, onProgress, isCancelled) => {
    const hits: SearchHit[] = [];
    for await (const result of view.search({ query, ...marker })) {
      if (isCancelled() || result === 'done') break;
      if ('progress' in result) {
        onProgress(result.progress);
        continue;
      }
      for (const { cfi, excerpt } of result.subitems) {
        hits.push({
          key: cfi,
          label: result.label || fallbackLabel,
          before: excerpt.pre,
          match: excerpt.match,
          after: excerpt.post,
          target: cfi,
        });
      }
      if (hits.length >= MAX_HITS) break;
    }
    return hits.slice(0, MAX_HITS);
  };
}
