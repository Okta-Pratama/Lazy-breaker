import type { SyncTableName } from '@lazy-breaker/core';
import type { LazyBreakerDb, OutboxEntry } from './database';

/**
 * Catat bahwa baris `rowId` berubah dan perlu dikirim. Satu entri per baris: perubahan
 * berikutnya hanya menaikkan `revision`, karena push selalu mengirim isi baris terbaru.
 * Panggil di dalam transaksi yang sama dengan penulisan barisnya.
 */
export async function enqueue(
  db: LazyBreakerDb,
  table: SyncTableName,
  rowId: string,
  nowMs: number,
): Promise<void> {
  const existing = await db.outbox.where('[table+rowId]').equals([table, rowId]).first();
  if (existing?.seq !== undefined) {
    await db.outbox.update(existing.seq, { revision: existing.revision + 1 });
    return;
  }
  await db.outbox.add({
    table,
    rowId,
    createdAt: new Date(nowMs).toISOString(),
    attempts: 0,
    revision: 0,
  });
}

export async function hasPending(
  db: LazyBreakerDb,
  table: SyncTableName,
  rowId: string,
): Promise<boolean> {
  return (await db.outbox.where('[table+rowId]').equals([table, rowId]).count()) > 0;
}

/**
 * Panggil `listener` tiap ada isi baru yang perlu dikirim (dipanggil di dalam transaksinya, jadi
 * cukup dipakai untuk menjadwalkan). Mengembalikan fungsi untuk berhenti mendengarkan.
 */
export function onLocalChange(db: LazyBreakerDb, listener: () => void): () => void {
  const added = () => {
    listener();
  };
  // Engine juga mengubah antrean (`attempts`, `lastError`). Hanya `revision` yang berarti ada isi
  // baru; tanpa pembeda ini, kiriman yang gagal akan memicu dirinya sendiri terus-menerus.
  const changed = (changes: Partial<OutboxEntry>) => {
    if ('revision' in changes) listener();
  };
  db.outbox.hook('creating', added);
  db.outbox.hook('updating', changed);
  return () => {
    db.outbox.hook('creating').unsubscribe(added);
    db.outbox.hook('updating').unsubscribe(changed);
  };
}
