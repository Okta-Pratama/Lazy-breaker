import type { BookFilesPort, CachedBookFile } from '../../ports/book-files';

const STORE = 'book_blobs';

/**
 * Cache file buku di IndexedDB, terpisah dari database sync (`lazy-breaker`) supaya file besar
 * tidak ikut migrasi skema Dexie. Blob disimpan apa adanya (browser menyimpannya sebagai file,
 * tidak disalin ke memori). Dipakai juga di WebView Android/Windows sampai ada versi
 * filesystem native (Fase 6/7).
 */
export function createWebBookFiles(dbName = 'lazy-breaker-files'): BookFilesPort {
  let opening: Promise<IDBDatabase> | null = null;

  const open = () => {
    opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        opening = null;
        reject(request.error ?? new Error('IndexedDB tidak bisa dibuka'));
      };
    });
    return opening;
  };

  const run = async <T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => {
        resolve(request.result);
      };
      tx.onerror = () => {
        reject(tx.error ?? new Error('Transaksi IndexedDB gagal'));
      };
      tx.onabort = () => {
        // QuotaExceededError (penyimpanan penuh) datang lewat abort.
        reject(tx.error ?? new Error('Transaksi IndexedDB dibatalkan'));
      };
    });
  };

  const all = () =>
    run<CachedBookFile[]>('readonly', (s) => s.getAll() as IDBRequest<CachedBookFile[]>);

  return {
    async get(bookId) {
      const value = await run<CachedBookFile | undefined>(
        'readonly',
        (s) => s.get(bookId) as IDBRequest<CachedBookFile | undefined>,
      );
      return value ?? null;
    },
    async put(bookId, blob, cachedAt) {
      const value: CachedBookFile = { blob, size: blob.size, cachedAt };
      await run('readwrite', (s) => s.put(value, bookId));
    },
    async remove(bookId) {
      await run('readwrite', (s) => s.delete(bookId));
    },
    async keys() {
      const keys = await run('readonly', (s) => s.getAllKeys());
      return keys.map(String);
    },
    async size() {
      return (await all()).reduce((total, file) => total + file.size, 0);
    },
    async clear() {
      await run('readwrite', (s) => s.clear());
    },
  };
}
