import type { SecureStoragePort } from '../../ports';

/**
 * localStorage di web. Jika localStorage tidak bisa dipakai (mode privat, kuota penuh),
 * nilai disimpan di memori supaya aplikasi tidak crash; nilainya hilang saat tab ditutup.
 */
export function createWebSecureStorage(prefix = 'lb:'): SecureStoragePort {
  const memory = new Map<string, string>();

  return {
    get(k) {
      try {
        const value = localStorage.getItem(prefix + k);
        if (value !== null) return Promise.resolve(value);
      } catch {
        // jatuh ke memori
      }
      return Promise.resolve(memory.get(k) ?? null);
    },
    set(k, v) {
      memory.set(k, v);
      try {
        localStorage.setItem(prefix + k, v);
      } catch {
        // cukup di memori
      }
      return Promise.resolve();
    },
    remove(k) {
      memory.delete(k);
      try {
        localStorage.removeItem(prefix + k);
      } catch {
        // abaikan
      }
      return Promise.resolve();
    },
  };
}
