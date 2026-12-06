import type { BookMetadata } from './metadata';
import { pdfDocumentOptions, pdfjs } from './pdfjs';

const COVER_WIDTH = 360;

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.8);
  });
}

const clean = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

/**
 * Judul/penulis dari info dokumen PDF dan sampul = render halaman 1 SEKALI saat ditambahkan,
 * lalu diunggah ke `book-covers`. Insbook merender halaman 1 di setiap kartu (audit §8.6 #1).
 */
export async function readPdfMetadata(file: Blob): Promise<BookMetadata> {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data, ...pdfDocumentOptions });
  const doc = await task.promise;
  try {
    const { info } = (await doc.getMetadata()) as { info: Record<string, unknown> };
    let cover: Blob | null = null;
    try {
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: COVER_WIDTH / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      cover = await canvasToJpeg(canvas);
    } catch {
      // Sampul opsional: buku tetap bisa ditambahkan tanpa sampul.
    }
    return {
      title: clean(info.Title),
      author: clean(info.Author),
      language: clean(info.Language),
      totalPages: doc.numPages,
      cover,
    };
  } finally {
    await task.destroy();
  }
}
