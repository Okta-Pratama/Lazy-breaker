import type { SecureStoragePort } from '../../ports';

/**
 * localStorage di web. Jika localStorage tidak bisa dipakai (mode privat, kuota penuh),
 * nilai disimpan di memori supaya aplikasi tidak crash; nilainya hilang saat tab ditutup.
 *
 * Memori hanya dipakai setelah localStorage terbukti gagal. Selama localStorage bekerja,
 * localStorage-lah sumber kebenarannya: jika tab lain logout (kunci dihapus), tab ini
 * harus ikut melihat `null`, bukan sesi lama dari memori.
 */
export function createWebSecureStorage(prefix = 'lb:'): SecureStoragePort {
  const memory = new Map<string, string>();
  let localStorageWorks = true;

  const attempt = <T>(fn: () => T): { ok: true; value: T } | { ok: false } => {
    if (!localStorageWorks) return { ok: false };
    try {
      return { ok: true, value: fn() };
    } catch {
      localStorageWorks = false;
      return { ok: false };
    }
  };

  return {
    get(k) {
      const result = attempt(() => localStorage.getItem(prefix + k));
      return Promise.resolve(result.ok ? result.value : (memory.get(k) ?? null));
    },
    set(k, v) {
      if (!attempt(() => localStorage.setItem(prefix + k, v)).ok) memory.set(k, v);
      return Promise.resolve();
    },
    remove(k) {
      memory.delete(k);
      attempt(() => localStorage.removeItem(prefix + k));
      return Promise.resolve();
    },
  };
}
