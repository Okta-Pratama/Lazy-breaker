import type { LazyBreakerDb } from '../local/database';
import { enqueue } from '../local/outbox';

/** Coba kirim lagi perubahan yang ditolak (mis. setelah masalahnya diperbaiki). */
export async function retryDead(db: LazyBreakerDb, seq: number, nowMs: number): Promise<void> {
  await db.transaction('rw', [db.outbox, db.outbox_dead], async () => {
    const dead = await db.outbox_dead.get(seq);
    if (!dead) return;
    await enqueue(db, dead.table, dead.rowId, nowMs);
    await db.outbox_dead.delete(seq);
  });
}

/**
 * Buang perubahan lokal yang ditolak server: hapus baris lokalnya dan reset cursor tabelnya,
 * sehingga sync berikutnya menarik ulang versi server (jika ada).
 */
export async function discardDead(db: LazyBreakerDb, seq: number): Promise<void> {
  const dead = await db.outbox_dead.get(seq);
  if (!dead) return;
  await db.transaction('rw', [db.table(dead.table), db.outbox_dead, db.sync_cursors], async () => {
    await db.table(dead.table).delete(dead.rowId);
    await db.sync_cursors.delete(dead.table);
    await db.outbox_dead.delete(seq);
  });
}
