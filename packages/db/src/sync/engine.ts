import { rowSchemas, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import type { LazyBreakerDb, OutboxEntry } from '../local/database';
import { enqueue, hasPending } from '../local/outbox';
import { pushOrder, tableMeta } from '../local/table-meta';
import { GatewayNetworkError, type PushResult, type RemoteGateway, type Row } from './gateway';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncStatus {
  state: SyncState;
  lastSyncedAt: string | null;
  pending: number;
  dead: number;
  lastError: string | null;
}

export interface SyncReport {
  pushed: number;
  pulled: number;
  dead: number;
  offline: boolean;
  error: string | null;
}

interface PushOutcome {
  pushed: number;
  dead: number;
  transient: number;
}

export interface SyncEngineOptions {
  db: LazyBreakerDb;
  gateway: RemoteGateway;
  /** Waktu disuntikkan agar tes deterministik. */
  now: () => number;
  pullBatchSize?: number;
}

const UNIQUE_VIOLATION = '23505';
/** Jendela tumpang-tindih pull untuk transaksi yang commit terlambat. */
const PULL_OVERLAP_MS = 30_000;
const NIL_UUID = '00000000-0000-0000-0000-000000000000';

/**
 * Sinkronisasi offline-first (01-arsitektur §4): PUSH outbox → PULL per tabel → merge LWW.
 * Hanya satu putaran berjalan pada satu waktu; pemicu bersamaan memakai putaran yang sama.
 */
export class SyncEngine {
  private readonly db: LazyBreakerDb;
  private readonly gateway: RemoteGateway;
  private readonly now: () => number;
  private readonly pullBatchSize: number;
  private running: Promise<SyncReport> | null = null;
  private status: SyncStatus = {
    state: 'idle',
    lastSyncedAt: null,
    pending: 0,
    dead: 0,
    lastError: null,
  };
  private readonly listeners = new Set<(s: SyncStatus) => void>();

  constructor(options: SyncEngineOptions) {
    this.db = options.db;
    this.gateway = options.gateway;
    this.now = options.now;
    this.pullBatchSize = options.pullBatchSize ?? 500;
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  subscribe(listener: (s: SyncStatus) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  syncNow(): Promise<SyncReport> {
    this.running ??= this.runOnce().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /**
   * Menunggu sync yang sedang berjalan (jika ada) tanpa memulai yang baru, mis. sebelum database
   * lokal dihapus karena akun berganti. Hasil atau error sync itu tidak diteruskan.
   */
  async idle(): Promise<void> {
    await this.running?.catch(() => undefined);
  }

  /** Muat ulang jumlah antrean & gagal (mis. setelah pengguna mengubah data). */
  async refreshCounts(): Promise<void> {
    this.setStatus({
      pending: await this.db.outbox.count(),
      dead: await this.db.outbox_dead.count(),
    });
  }

  private async runOnce(): Promise<SyncReport> {
    this.setStatus({ state: 'syncing' });
    const report: SyncReport = { pushed: 0, pulled: 0, dead: 0, offline: false, error: null };
    try {
      const pushed = await this.push();
      report.pushed = pushed.pushed;
      report.dead = pushed.dead;
      report.pulled = await this.pull();
      this.setStatus({
        state: pushed.transient > 0 ? 'error' : 'idle',
        lastSyncedAt: new Date(this.now()).toISOString(),
        lastError: pushed.transient > 0 ? 'Sebagian perubahan akan dicoba lagi.' : null,
      });
    } catch (error) {
      if (error instanceof GatewayNetworkError) {
        report.offline = true;
        this.setStatus({ state: 'offline', lastError: null });
      } else {
        report.error = error instanceof Error ? error.message : String(error);
        this.setStatus({ state: 'error', lastError: report.error });
      }
    }
    await this.refreshCounts();
    return report;
  }

  /** Kirim semua isi outbox, tabel induk lebih dulu. */
  async push(): Promise<PushOutcome> {
    const total: PushOutcome = { pushed: 0, dead: 0, transient: 0 };
    for (const table of pushOrder) {
      const outcome = await this.pushTable(table);
      total.pushed += outcome.pushed;
      total.dead += outcome.dead;
      total.transient += outcome.transient;
    }
    return total;
  }

  private async pushTable(table: SyncTableName, isRetry = false): Promise<PushOutcome> {
    const outcome: PushOutcome = { pushed: 0, dead: 0, transient: 0 };
    const entries = await this.db.outbox.where('table').equals(table).sortBy('seq');
    if (entries.length === 0) return outcome;

    const meta = tableMeta[table];
    const local = await this.db.rows(table).bulkGet(entries.map((e) => e.rowId));
    const batch: Array<{ entry: OutboxEntry; row: Row }> = [];
    for (const [i, entry] of entries.entries()) {
      const row = local[i];
      // Baris sudah tidak ada di lokal (mis. setelah logout parsial): tidak ada yang dikirim.
      if (row === undefined) await this.removeEntry(entry, entry.revision);
      else batch.push({ entry, row });
    }
    if (batch.length === 0) return outcome;

    // Sesi yang sudah berhenti dikirim lebih dulu, supaya index "satu sesi berjalan" di server
    // sudah lega saat sesi baru yang masih berjalan tiba.
    if (table === 'activity_sessions') {
      batch.sort((a, b) => Number(a.row.ended_at === null) - Number(b.row.ended_at === null));
    }

    const results = await this.gateway.push(
      table,
      batch.map((b) => b.row),
      meta,
    );
    const byId = new Map(results.map((r) => [r.id, r]));
    let runningConflict = false;

    for (const { entry, row } of batch) {
      const result: PushResult | undefined = byId.get(entry.rowId);
      if (result?.ok) {
        await this.removeEntry(entry, entry.revision);
        outcome.pushed += 1;
      } else if (
        result &&
        table === 'activity_sessions' &&
        result.code === UNIQUE_VIOLATION &&
        row.ended_at === null &&
        !isRetry
      ) {
        runningConflict = true;
      } else if (result?.permanent) {
        await this.moveToDead(entry, row, result.code, result.message);
        outcome.dead += 1;
      } else {
        await this.db.outbox.update(entry.seq ?? -1, {
          attempts: entry.attempts + 1,
          lastError: result?.message ?? 'Tidak ada jawaban dari server',
        });
        outcome.transient += 1;
      }
    }

    if (runningConflict) {
      await this.resolveRunningSessions();
      const retry = await this.pushTable(table, true);
      outcome.pushed += retry.pushed;
      outcome.dead += retry.dead;
      outcome.transient += retry.transient;
    }
    return outcome;
  }

  /**
   * Dua sesi berjalan bersamaan (offline di dua perangkat): ambil sesi dari server, lalu hentikan
   * semua sesi yang lebih lama tepat saat sesi terbaru dimulai (01-arsitektur §4.4).
   */
  private async resolveRunningSessions(): Promise<void> {
    await this.pullTable('activity_sessions');
    const sessions = this.db.rows('activity_sessions');
    const running = (await sessions.toArray())
      .filter((s) => s.ended_at === null && s.deleted_at === null)
      .sort((a, b) => a.started_at.localeCompare(b.started_at));
    const newest = running.at(-1);
    if (!newest) return;
    await this.db.transaction('rw', [sessions, this.db.outbox], async () => {
      for (const old of running.slice(0, -1)) {
        const stamp = new Date(this.now()).toISOString();
        await sessions.put({ ...old, ended_at: newest.started_at, updated_at: stamp });
        await enqueue(this.db, 'activity_sessions', old.id, this.now());
      }
    });
  }

  /** Tarik perubahan semua tabel sejak cursor terakhir. Mengembalikan jumlah baris yang diterapkan. */
  async pull(): Promise<number> {
    let applied = 0;
    for (const table of pushOrder) applied += await this.pullTable(table);
    return applied;
  }

  private async pullTable(table: SyncTableName): Promise<number> {
    const meta = tableMeta[table];
    const schema = rowSchemas[table];
    const store = this.db.rows(table);
    let cursorRow = await this.db.sync_cursors.get(table);
    // updated_at diisi now() saat transaksi MULAI, tetapi baris baru terlihat saat COMMIT. Transaksi
    // lambat bisa muncul dengan updated_at di belakang cursor. Mulai sedikit lebih awal (jendela
    // tumpang-tindih); baris yang sudah ada hanya ditimpa versi yang sama, jadi aman.
    let cursor = cursorRow
      ? {
          updatedAt: new Date(Date.parse(cursorRow.updatedAt) - PULL_OVERLAP_MS).toISOString(),
          // UUID nol = lebih kecil dari semua id; '' ditolak Postgres karena kolom pk bertipe uuid.
          id: NIL_UUID,
        }
      : null;
    let applied = 0;

    for (;;) {
      const rows = await this.gateway.pullSince(table, cursor, this.pullBatchSize, meta);
      for (const raw of rows) {
        const parsed = schema.safeParse(raw);
        if (!parsed.success) continue; // baris rusak dari server tidak boleh merusak data lokal
        const row = parsed.data as RowOf<typeof table>;
        const id = String((row as Record<string, unknown>)[meta.pk]);
        // Edit lokal yang belum terkirim menang; ia akan dikirim di push berikutnya (LWW).
        // Cek + tulis dalam SATU transaksi: edit lokal tidak bisa menyelip di antaranya.
        const written = await this.db.transaction('rw', [store, this.db.outbox], async () => {
          if (await hasPending(this.db, table, id)) return false;
          await store.put(row);
          return true;
        });
        if (written) applied += 1;
      }
      const last = rows.at(-1);
      if (last) {
        cursor = { updatedAt: String(last.updated_at), id: String(last[meta.pk]) };
        cursorRow = { table, ...cursor };
        await this.db.sync_cursors.put(cursorRow);
      }
      if (rows.length < this.pullBatchSize) break;
    }
    return applied;
  }

  private async removeEntry(entry: OutboxEntry, revision: number): Promise<void> {
    if (entry.seq === undefined) return;
    const seq = entry.seq;
    await this.db.transaction('rw', this.db.outbox, async () => {
      const current = await this.db.outbox.get(seq);
      // Baris diubah lagi selama push berlangsung: biarkan antre agar perubahan baru ikut terkirim.
      if (current && current.revision === revision) await this.db.outbox.delete(seq);
    });
  }

  private async moveToDead(
    entry: OutboxEntry,
    row: Row,
    code: string,
    message: string,
  ): Promise<void> {
    await this.db.transaction('rw', [this.db.outbox, this.db.outbox_dead], async () => {
      await this.db.outbox_dead.add({
        table: entry.table,
        rowId: entry.rowId,
        payload: row,
        code,
        message,
        failedAt: new Date(this.now()).toISOString(),
      });
      if (entry.seq !== undefined) await this.db.outbox.delete(entry.seq);
    });
  }

  private setStatus(patch: Partial<SyncStatus>): void {
    this.status = { ...this.status, ...patch };
    for (const listener of this.listeners) listener(this.status);
  }
}
