// Lazy Breaker: stub, bukan file upstream. Hanya EPUB yang dibawa (lihat README.md);
// view.js tetap mengimpor modul ini secara dinamis, jadi filenya harus ada agar build berhasil.
export const isMOBI = async () => false;
export class MOBI {
  constructor() {
    throw new Error('Format buku ini tidak didukung Lazy Breaker');
  }
}
