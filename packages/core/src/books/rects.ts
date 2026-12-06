import type { HighlightRect } from './location';

/** Bentuk minimal `DOMRect` yang dibutuhkan, supaya core tetap tanpa DOM. */
export interface ClientRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Port dari Insbook `PDFReader.handleMouseUp`: kotak seleksi teks (koordinat layar) diubah
 * ke koordinat halaman pada zoom 1, supaya highlight tetap pas saat zoom berubah.
 * Kotak kosong dibuang dan kotak kembar (span teks pdf.js sering bertumpuk) digabung.
 */
export function normalizeRects(
  clientRects: readonly ClientRectLike[],
  pageRect: Pick<ClientRectLike, 'left' | 'top'>,
  scale: number,
): HighlightRect[] {
  if (!(scale > 0)) throw new RangeError(`Zoom tidak valid: ${scale}`);
  const seen = new Set<string>();
  const result: HighlightRect[] = [];
  for (const r of clientRects) {
    if (r.width <= 0 || r.height <= 0) continue;
    const rect = {
      x: round2((r.left - pageRect.left) / scale),
      y: round2((r.top - pageRect.top) / scale),
      width: round2(r.width / scale),
      height: round2(r.height / scale),
    };
    const key = `${rect.x}|${rect.y}|${rect.width}|${rect.height}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(rect);
  }
  return result;
}

/** Kebalikan `normalizeRects`: koordinat halaman → piksel pada zoom `scale`. */
export function denormalizeRects(rects: readonly HighlightRect[], scale: number): HighlightRect[] {
  return rects.map((r) => ({
    x: r.x * scale,
    y: r.y * scale,
    width: r.width * scale,
    height: r.height * scale,
  }));
}
