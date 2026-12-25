import type { PrintPort } from '../../ports';

export function createWebPrint(): PrintPort {
  return {
    print(title) {
      // Judul halaman menjadi nama file bawaan saat disimpan sebagai PDF.
      const before = document.title;
      document.title = title;
      window.print();
      document.title = before;
      return Promise.resolve();
    },
  };
}
