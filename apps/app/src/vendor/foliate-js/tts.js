// Lazy Breaker: stub, bukan file upstream. Hanya EPUB yang dibawa (lihat README.md);
// view.js tetap mengimpor modul ini secara dinamis, jadi filenya harus ada agar build berhasil.
export class TTS {
  constructor() {
    throw new Error('Text-to-speech belum didukung Lazy Breaker');
  }
}
