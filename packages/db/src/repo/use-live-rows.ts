import { useLiveQuery } from 'dexie-react-hooks';

/**
 * Data lokal yang otomatis diperbarui setiap kali Dexie berubah (termasuk hasil sync).
 * `undefined` = masih memuat pertama kali; tampilkan skeleton hanya jika lebih dari 300 ms (09 §7).
 */
export function useLiveRows<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  return useLiveQuery(query, deps);
}
