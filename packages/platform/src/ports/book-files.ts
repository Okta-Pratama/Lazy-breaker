// Cache file buku di perangkat (07 §3.4): supaya buku yang sudah dibuka bisa dibaca offline.
export interface CachedBookFile {
  blob: Blob;
  size: number;
  /** Epoch ms saat file disimpan. */
  cachedAt: number;
}

export interface BookFilesPort {
  get(bookId: string): Promise<CachedBookFile | null>;
  put(bookId: string, blob: Blob, cachedAt: number): Promise<void>;
  remove(bookId: string): Promise<void>;
  /** Id buku yang tersedia offline. */
  keys(): Promise<string[]>;
  /** Total ukuran cache dalam byte. */
  size(): Promise<number>;
  /** Hapus semua (dipanggil saat keluar akun, perangkat bisa dipakai bersama). */
  clear(): Promise<void>;
}
