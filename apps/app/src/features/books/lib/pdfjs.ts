import { pdfjs } from 'react-pdf';

/**
 * Worker, cMaps, dan font standar pdf.js di-host sendiri (bukan CDN), supaya reader tetap
 * jalan offline dan di WebView Android/Windows. cMaps, font, wasm (dekoder JPEG2000/JBIG2), dan
 * profil ICC disalin plugin `pdfjsAssets` di vite.config.ts ke /pdfjs/.
 * Modul ini diimpor oleh semua kode yang memakai react-pdf, jadi pengaturan worker selalu
 * dipasang setelah modul react-pdf dievaluasi (lihat README react-pdf).
 */
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const base = import.meta.env.BASE_URL;

export const pdfDocumentOptions = {
  cMapUrl: `${base}pdfjs/cmaps/`,
  standardFontDataUrl: `${base}pdfjs/standard_fonts/`,
  wasmUrl: `${base}pdfjs/wasm/`,
  iccUrl: `${base}pdfjs/iccs/`,
} as const;

export { pdfjs };
