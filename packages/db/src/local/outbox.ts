import type { SyncTableName } from '@lazy-breaker/core';
import type { LazyBreakerDb } from './database';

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
