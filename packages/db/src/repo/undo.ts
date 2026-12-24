import type { SyncTableName } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '../local/database';
import { enqueue } from '../local/outbox';
import { tableMeta } from '../local/table-meta';

type AnyRow = Record<string, unknown>;

/**
 * Jalankan `action`, lalu kembalikan fungsi yang membatalkannya. Dipakai tombol "Urungkan":
 * satu aksi hapus bisa mengubah banyak baris (papan + kolom + kartu, atau jadwal berulang yang
 * dipotong + pengecualian), jadi keadaan sebelum aksi dicatat per baris, bukan ditebak ulang.
 *
 * `tables` = tabel yang mungkin disentuh aksi. Hanya baris yang ditulis aksi itu sendiri (ada di
 * outbox) yang dibatalkan, supaya perubahan dari perangkat lain yang kebetulan masuk tidak ikut
 * dikembalikan.
 */
export async function runUndoable(
  db: LazyBreakerDb,
  tables: readonly SyncTableName[],
  now: () => number,
  action: () => Promise<void>,
): Promise<() => Promise<void>> {
  const before = new Map<SyncTableName, Map<string, AnyRow>>();
  for (const table of tables) before.set(table, await snapshot(db, table));

  await action();

  const pending = new Set((await db.outbox.toArray()).map((e) => `${e.table}:${e.rowId}`));
  const changed: { table: SyncTableName; id: string; old: AnyRow | null }[] = [];
  for (const table of tables) {
    const old = before.get(table);
    for (const [id, row] of await snapshot(db, table)) {
      const previous = old?.get(id) ?? null;
      if (previous && previous.updated_at === row.updated_at) continue;
      if (pending.has(`${table}:${id}`)) changed.push({ table, id, old: previous });
    }
  }

  return async () => {
    const nowMs = now();
    const stamp = new Date(nowMs).toISOString();
    const stores = tables.map((table) => db.table<AnyRow, string>(table));
    await db.transaction('rw', [...stores, db.outbox], async () => {
      for (const { table, id, old } of changed) {
        const store = db.table<AnyRow, string>(table);
        const current = await store.get(id);
        // Baris yang baru dibuat aksi (mis. pengecualian "hanya hari ini") cukup dihapus lagi.
        const row = old ?? (current ? { ...current, deleted_at: stamp } : null);
        if (!row) continue;
        await store.put({ ...row, updated_at: stamp });
        await enqueue(db, table, id, nowMs);
      }
    });
  };
}

async function snapshot(db: LazyBreakerDb, table: SyncTableName): Promise<Map<string, AnyRow>> {
  const pk = tableMeta[table].pk;
  const rows = await db.table<AnyRow, string>(table).toArray();
  return new Map(rows.map((row) => [String(row[pk]), row]));
}
