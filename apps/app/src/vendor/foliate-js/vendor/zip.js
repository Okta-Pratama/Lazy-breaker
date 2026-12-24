// Lazy Breaker: stub, bukan file upstream. Hanya EPUB yang dibawa (lihat README.md);
// view.js tetap mengimpor modul ini secara dinamis, jadi filenya harus ada agar build berhasil.
const unsupported = () => {
  throw new Error('Lazy Breaker membuka ZIP EPUB lewat fflate (lib/epub-loader.ts)');
};
export const configure = unsupported;
export class ZipReader {
  constructor() {
    unsupported();
  }
}
export class BlobReader {}
export class TextWriter {}
export class BlobWriter {}
