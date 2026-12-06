import { unzipSync } from 'fflate';
import type { EpubLoader } from '@/vendor/foliate-js/epub.js';

const decoder = new TextDecoder();

/**
 * Pembaca ZIP untuk `EPUB` foliate-js memakai fflate (sudah dipakai untuk metadata), sebagai
 * ganti zip.js bawaan view.js. Daftar isi ZIP dibaca sekali untuk ukuran berkas; setiap berkas
 * baru didekompresi saat diminta, jadi EPUB besar tidak diurai seluruhnya di depan.
 */
export function createZipLoader(zip: Uint8Array): EpubLoader {
  const sizes = new Map<string, number>();
  unzipSync(zip, {
    filter: (file) => {
      sizes.set(file.name, file.originalSize);
      return false;
    },
  });

  const read = (name: string): Uint8Array | null => {
    if (!sizes.has(name)) return null;
    return unzipSync(zip, { filter: (file) => file.name === name })[name] ?? null;
  };

  return {
    loadText: (name) => {
      const bytes = read(name);
      return bytes ? decoder.decode(bytes) : null;
    },
    loadBlob: (name, type) => {
      const bytes = read(name);
      return bytes ? new Blob([new Uint8Array(bytes)], type ? { type } : {}) : null;
    },
    getSize: (name) => sizes.get(name) ?? 0,
  };
}
