// Lazy Breaker: stub, bukan file upstream. Hanya EPUB yang dibawa (lihat README.md);
// view.js tetap mengimpor modul ini secara dinamis, jadi filenya harus ada agar build berhasil.
const unsupported = () => {
  throw new Error('Format buku ini tidak didukung Lazy Breaker');
};
export const makeComicBook = unsupported;
