import { syncTableNames } from '@lazy-breaker/core';
import { inSpaceTables, type LazyBreakerDb, type SyncEngine } from '@lazy-breaker/db';
import type { Platform } from '@lazy-breaker/platform';
import { clearRescueNotes } from './rescue-store';

/** Kunci Dexie `kv`: id pengguna pemilik seluruh data lokal di perangkat ini. */
export const LOCAL_OWNER_KEY = 'local-data-owner';

/**
 * Menghapus semua data pribadi di perangkat: database lokal (termasuk antrean), catatan darurat
 * papan dan buku, file buku yang di-cache, notifikasi terjadwal, dan Guard. Dipakai saat keluar dan saat akun lain masuk.
 */
export async function clearLocalData(
  db: LazyBreakerDb,
  platform: Platform,
  engine: SyncEngine,
): Promise<void> {
  await db.delete();
  await db.open();
  clearRescueNotes();
  await platform.bookFiles.clear();
  await platform.notifications.cancelAll();
  if (platform.guard.isSupported()) await platform.guard.stop();
  await engine.refreshCounts();
}

/**
 * Memastikan data lokal milik `userId` sebelum layar mana pun membacanya (01-arsitektur §5).
 * Data lokal biasanya dihapus saat "Keluar". Namun sesi juga bisa berakhir tanpa itu (akun
 * dihapus, token dicabut), lalu akun lain masuk di perangkat yang sama. Dalam kasus itu data
 * akun lama dihapus dulu, termasuk perubahan yang belum terkirim (tidak bisa dikirim tanpa
 * sesinya).
 *
 * @returns `true` jika data akun lain dihapus.
 */
export async function claimLocalData(
  db: LazyBreakerDb,
  userId: string,
  clear: () => Promise<void>,
): Promise<boolean> {
  const owner = (await db.kv.get(LOCAL_OWNER_KEY))?.value;
  if (owner === userId) return false;
  // Tanpa penanda: data dibuat sebelum penanda ini ada, jadi pemiliknya dilihat dari isinya.
  const foreign = owner !== undefined || (await hasForeignRows(db, userId));
  if (foreign) await clear();
  await db.kv.put({ key: LOCAL_OWNER_KEY, value: userId });
  return foreign;
}

const sharedTables = new Set<string>(['spaces', 'space_members', ...inSpaceTables]);

async function hasForeignRows(db: LazyBreakerDb, userId: string): Promise<boolean> {
  for (const table of syncTableNames) {
    // Ruang tim berisi baris buatan anggota lain secara sah; itu bukan tanda akun lain.
    if (sharedTables.has(table)) continue;
    // `profiles` memakai id pengguna sebagai pk; tabel lain punya kolom user_id.
    const column = table === 'profiles' ? 'id' : 'user_id';
    const foreign = await db
      .table<Record<string, unknown>>(table)
      .filter((row) => row[column] !== userId)
      .first();
    if (foreign) return true;
  }
  return false;
}
