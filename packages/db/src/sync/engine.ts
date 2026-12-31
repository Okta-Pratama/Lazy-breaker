import { rowSchemas, type SyncTableName } from '@lazy-breaker/core';
import {
  inSpaceTables,
  markPulledOnce,
  readLastSynced,
  writeLastSynced,
  type LazyBreakerDb,
  type OutboxEntry,
} from '../local/database';
import { enqueue } from '../local/outbox';
import { pushOrder, tableMeta } from '../local/table-meta';
import { GatewayNetworkError, type PushResult, type RemoteGateway, type Row } from './gateway';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncStatus {
  state: SyncState;
  /** Diingat perangkat: tetap ada setelah aplikasi dibuka ulang. */
  lastSyncedAt: string | null;
  /** Sudah selesai mengunduh sejak aplikasi dibuka, jadi data lokal bukan sisa sesi lalu. */
  fresh: boolean;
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
  /**
   * Pengguna yang sedang masuk. Bila diisi, engine mengurus masuk/keluar ruang tim
   * (11-fitur-tim §7.4): tarik penuh ruang baru, bersihkan data ruang yang ditinggalkan.
   */
  userId?: () => string | null;
}

/** Kejadian ruang tim untuk UI (mis. toast "Kamu dikeluarkan dari Tim X"). */
export type SpaceEvent =
  | { type: 'joined'; spaceId: string }
  | { type: 'removed'; spaceId: string; droppedChanges: number };

/** Ruang yang isinya sudah ada di perangkat ini (kv). Tidak ada = belum pernah dicatat. */
const KNOWN_SPACES_KEY = 'spaces.known';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';
/**
 * Baris anak bisa tiba sebelum induknya (induk gagal sementara atau masih di batch lain). 23503
 * dicoba lagi sampai batas ini, baru dianggap permanen.
 */
export const FK_RETRY_LIMIT = 10;
/** Jendela tumpang-tindih pull untuk transaksi yang commit terlambat. */
const PULL_OVERLAP_MS = 30_000;
const NIL_UUID = '00000000-0000-0000-0000-000000000000';
/**
 * Tabel yang diunduh bersamaan. Satu per satu membuat perangkat baru menunggu puluhan kali
 * bolak-balik ke server; lebih banyak dari ini tidak menambah cepat di jaringan HP.
 */
const PULL_AT_ONCE = 6;
/** Bel Realtime untuk baris yang baru dikirim perangkat ini datang dalam rentang ini. */
const ECHO_MS = 10_000;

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
  private followUp: Promise<SyncReport> | null = null;
  private status: SyncStatus = {
    state: 'idle',
    lastSyncedAt: null,
    fresh: false,
    pending: 0,
    dead: 0,
    lastError: null,
  };
  private readonly listeners = new Set<(s: SyncStatus) => void>();
  private readonly spaceListeners = new Set<(e: SpaceEvent) => void>();
  private readonly userId: (() => string | null) | undefined;
  /** `tabel:id` yang baru terkirim dari perangkat ini → kapan. */
  private readonly sent = new Map<string, number>();

  constructor(options: SyncEngineOptions) {
    this.db = options.db;
    this.gateway = options.gateway;
    this.now = options.now;
    this.pullBatchSize = options.pullBatchSize ?? 500;
    this.userId = options.userId;
  }

  subscribeSpaceEvents(listener: (e: SpaceEvent) => void): () => void {
    this.spaceListeners.add(listener);
    return () => this.spaceListeners.delete(listener);
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  subscribe(listener: (s: SyncStatus) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  syncNow(): Promise<SyncReport> {
    if (this.running) {
      // Perubahan yang dibuat saat sync berjalan bisa sudah melewati fase push-nya: jalankan
      // sekali lagi sesudahnya. Permintaan beruntun digabung menjadi satu sync tambahan.
      this.followUp ??= this.running
        .catch(() => undefined)
        .then(() => {
          this.followUp = null;
          return this.syncNow();
        });
      return this.followUp;
    }
    return this.start({ pull: true });
  }

  /**
   * Kirim perubahan baru tanpa mengunduh apa pun: dipakai sesaat setelah pengguna mengubah
   * sesuatu dan saat aplikasi ditinggalkan (About #199). Yang pernah gagal menunggu `syncNow`.
   */
  async pushNow(): Promise<void> {
    const fresh = await this.db.outbox.filter((e) => e.attempts === 0).count();
    if (this.running) await this.syncNow();
    else if (fresh > 0) await this.start({ pull: false });
  }

  /**
   * Baris ini baru saja dikirim perangkat ini? Bel Realtime juga berbunyi untuk kiriman sendiri;
   * tanpa pembeda ini setiap ketukan memicu unduhan semua tabel.
   */
  justSent(table: string, id: string): boolean {
    const at = this.sent.get(`${table}:${id}`);
    return at !== undefined && this.now() - at < ECHO_MS;
  }

  private start(options: { pull: boolean }): Promise<SyncReport> {
    this.running = this.runOnce(options).finally(() => {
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

  /** Muat ulang yang dicatat di database (mis. setelah pengguna mengubah data, atau dihapus). */
  async refreshCounts(): Promise<void> {
    const lastSyncedAt = await readLastSynced(this.db);
    this.setStatus({
      pending: await this.db.outbox.count(),
      dead: await this.db.outbox_dead.count(),
      lastSyncedAt,
      fresh: this.status.fresh && lastSyncedAt !== null,
    });
  }

  private async runOnce({ pull }: { pull: boolean }): Promise<SyncReport> {
    this.setStatus({ state: 'syncing' });
    const report: SyncReport = { pushed: 0, pulled: 0, dead: 0, offline: false, error: null };
    try {
      const pushed = await this.push({ freshOnly: !pull });
      report.pushed = pushed.pushed;
      report.dead = pushed.dead;
      if (pull) {
        report.pulled = await this.pull();
        report.pulled += await this.reconcileSpaces();
        await markPulledOnce(this.db);
        const at = new Date(this.now()).toISOString();
        await writeLastSynced(this.db, at);
        this.setStatus({ lastSyncedAt: at, fresh: true });
      }
      this.setStatus({
        state: pushed.transient > 0 ? 'error' : 'idle',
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

  /** Kirim isi outbox, tabel induk lebih dulu. `freshOnly` = lewati yang pernah gagal. */
  async push({ freshOnly = false }: { freshOnly?: boolean } = {}): Promise<PushOutcome> {
    const total: PushOutcome = { pushed: 0, dead: 0, transient: 0 };
    const cutoff = this.now() - ECHO_MS;
    for (const [key, at] of this.sent) if (at < cutoff) this.sent.delete(key);
    for (const table of pushOrder) {
      const outcome = await this.pushTable(table, { freshOnly });
      total.pushed += outcome.pushed;
      total.dead += outcome.dead;
      total.transient += outcome.transient;
    }
    return total;
  }

  private async pushTable(
    table: SyncTableName,
    { freshOnly = false, isRetry = false }: { freshOnly?: boolean; isRetry?: boolean } = {},
  ): Promise<PushOutcome> {
    const outcome: PushOutcome = { pushed: 0, dead: 0, transient: 0 };
    const queued = await this.db.outbox.where('table').equals(table).sortBy('seq');
    const entries = freshOnly ? queued.filter((e) => e.attempts === 0) : queued;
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

    // Baris buatan anggota lain (ruang tim) pasti sudah ada di server: kirim sebagai UPDATE.
    // Upsert ditolak karena Postgres tetap memeriksa policy INSERT (pembuat = diri sendiri)
    // walau barisnya sudah ada.
    const me = this.userId?.();
    const isShared = (row: Row) =>
      me !== undefined &&
      me !== null &&
      (inSpaceTables.has(table) || table === 'spaces') &&
      row.user_id !== me;
    const own = batch.filter((b) => !isShared(b.row)).map((b) => b.row);
    const shared = batch.filter((b) => isShared(b.row)).map((b) => b.row);
    const results = [
      ...(own.length > 0 ? await this.gateway.push(table, own, meta) : []),
      ...(shared.length > 0
        ? await this.gateway.push(table, shared, { ...meta, pushMode: 'update' })
        : []),
    ];
    const byId = new Map(results.map((r) => [r.id, r]));
    let runningConflict = false;

    for (const { entry, row } of batch) {
      const result: PushResult | undefined = byId.get(entry.rowId);
      if (result?.ok) {
        await this.removeEntry(entry, entry.revision);
        this.sent.set(`${table}:${entry.rowId}`, this.now());
        outcome.pushed += 1;
      } else if (
        result &&
        table === 'activity_sessions' &&
        result.code === UNIQUE_VIOLATION &&
        row.ended_at === null &&
        !isRetry
      ) {
        runningConflict = true;
      } else if (
        result?.permanent &&
        !(result.code === FOREIGN_KEY_VIOLATION && entry.attempts + 1 < FK_RETRY_LIMIT)
      ) {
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
      const retry = await this.pushTable(table, { freshOnly, isRetry: true });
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
    return this.pullTables(pushOrder);
  }

  private async pullTables(tables: Iterable<SyncTableName>, spaceId?: string): Promise<number> {
    const queue = [...tables];
    let applied = 0;
    const workers = Array.from({ length: PULL_AT_ONCE }, async () => {
      for (let table = queue.shift(); table; table = queue.shift()) {
        try {
          const count = await this.pullTable(table, spaceId);
          applied += count;
        } catch (error) {
          queue.length = 0;
          throw error;
        }
      }
    });
    // Tunggu semuanya berhenti sebelum melapor gagal: tidak boleh ada tulisan yang menyusul saat
    // sync sudah dianggap selesai (mis. database sedang dihapus karena akun berganti).
    await Promise.allSettled(workers);
    await Promise.all(workers);
    return applied;
  }

  /**
   * `spaceId` diisi = tarik penuh satu ruang (sejak awal, tanpa menggeser cursor tabel), dipakai
   * saat baru bergabung ke ruang yang barisnya lebih tua dari cursor.
   */
  private async pullTable(table: SyncTableName, spaceId?: string): Promise<number> {
    const meta = tableMeta[table];
    let cursorRow = spaceId ? undefined : await this.db.sync_cursors.get(table);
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
      const rows = await this.gateway.pullSince(
        table,
        cursor,
        this.pullBatchSize,
        meta,
        spaceId ? { spaceId } : undefined,
      );
      applied += await this.applyRows(table, rows);
      const last = rows.at(-1);
      if (last) {
        cursor = { updatedAt: String(last.updated_at), id: String(last[meta.pk]) };
        if (!spaceId) {
          cursorRow = { table, ...cursor };
          await this.db.sync_cursors.put(cursorRow);
        }
      }
      if (rows.length < this.pullBatchSize) break;
    }
    return applied;
  }

  /**
   * Tulis satu batch dari server. Cek antrean + tulis dalam SATU transaksi: edit lokal tidak bisa
   * menyelip di antaranya. Mengembalikan jumlah baris yang benar-benar berubah.
   */
  private async applyRows(table: SyncTableName, raws: readonly Row[]): Promise<number> {
    if (raws.length === 0) return 0;
    const { pk } = tableMeta[table];
    const store = this.db.rows(table);
    // Baris rusak dari server tidak boleh merusak data lokal.
    const rows = raws.flatMap((raw) => {
      const parsed = rowSchemas[table].safeParse(raw);
      return parsed.success ? [parsed.data] : [];
    });
    const ids = rows.map((row) => String((row as Record<string, unknown>)[pk]));
    return this.db.transaction('rw', [store, this.db.outbox], async () => {
      // Edit lokal yang belum terkirim menang; ia akan dikirim di push berikutnya (LWW).
      const queued = await this.db.outbox.where('table').equals(table).toArray();
      const waiting = new Set(queued.map((e) => e.rowId));
      const local = await store.bulkGet(ids);
      const changed = rows.filter((row, i) => {
        // Jendela tumpang-tindih mengirim ulang baris yang sama; menulisnya lagi hanya membuat
        // semua layar menghitung ulang.
        return !waiting.has(ids[i] ?? '') && JSON.stringify(local[i]) !== JSON.stringify(row);
      });
      await store.bulkPut(changed);
      return changed.length;
    });
  }

  /**
   * Bandingkan keanggotaan aktif saya dengan ruang yang isinya sudah ada di perangkat:
   * - ruang baru → tarik penuh isi ruang itu (baris lamanya ada di belakang cursor);
   * - keluar/dikeluarkan/ruang dihapus → buang data lokal ruang itu beserta antreannya.
   * Mengembalikan jumlah baris yang ditarik.
   */
  async reconcileSpaces(): Promise<number> {
    const me = this.userId?.();
    if (!me) return 0;
    const spaces = new Map((await this.db.rows('spaces').toArray()).map((s) => [s.id, s]));
    const active = new Set(
      (await this.db.rows('space_members').where('user_id').equals(me).toArray())
        // Baris ruang yang belum ada di lokal (lebih tua dari cursor) dianggap masih hidup.
        .filter(
          (m) => m.deleted_at === null && (spaces.get(m.space_id)?.deleted_at ?? null) === null,
        )
        .map((m) => m.space_id),
    );
    const stored = (await this.db.kv.get(KNOWN_SPACES_KEY))?.value;
    if (!Array.isArray(stored)) {
      // Pertama kali dicatat: semua ruang aktif sudah ikut tertarik oleh pull biasa.
      await this.db.kv.put({ key: KNOWN_SPACES_KEY, value: [...active] });
      return 0;
    }
    const known = new Set(stored.filter((v): v is string => typeof v === 'string'));
    let pulled = 0;

    for (const spaceId of active) {
      if (known.has(spaceId)) continue;
      pulled += await this.pullTables(['spaces', 'space_members', ...inSpaceTables], spaceId);
      known.add(spaceId);
      await this.db.kv.put({ key: KNOWN_SPACES_KEY, value: [...known] });
      this.emitSpace({ type: 'joined', spaceId });
    }
    for (const spaceId of [...known]) {
      if (active.has(spaceId)) continue;
      const droppedChanges = await this.purgeSpace(spaceId, me);
      known.delete(spaceId);
      await this.db.kv.put({ key: KNOWN_SPACES_KEY, value: [...known] });
      this.emitSpace({ type: 'removed', spaceId, droppedChanges });
    }
    return pulled;
  }

  /** Hapus isi satu ruang dari perangkat ini. Mengembalikan jumlah perubahan antre yang dibuang. */
  private async purgeSpace(spaceId: string, me: string): Promise<number> {
    const tables = [...inSpaceTables].map((t) => this.db.rows(t));
    const local = [
      this.db.outbox,
      this.db.rows('space_members'),
      this.db.whiteboard_drafts,
      this.db.whiteboard_scene_cache,
      this.db.whiteboard_file_cache,
      this.db.whiteboard_frame_cache,
      this.db.notebook_files,
    ];
    return this.db.transaction('rw', [...tables, ...local], async () => {
      let dropped = 0;
      for (const table of inSpaceTables) {
        const store = this.db.rows(table);
        const ids = (await store.where('space_id').equals(spaceId).primaryKeys()).map(String);
        if (ids.length === 0) continue;
        const queued = await this.db.outbox
          .where('[table+rowId]')
          .anyOf(ids.map((id) => [table, id]))
          .primaryKeys();
        dropped += queued.length;
        await this.db.outbox.bulkDelete(queued);
        await store.bulkDelete(ids);
        if (table === 'whiteboard_frames') {
          await this.db.whiteboard_frame_cache.where('frameId').anyOf(ids).delete();
        }
        if (table === 'notebooks') {
          await this.db.notebook_files.where('notebookId').anyOf(ids).delete();
        }
        if (table === 'whiteboards') {
          await this.db.whiteboard_drafts.bulkDelete(ids);
          await this.db.whiteboard_scene_cache.bulkDelete(ids);
          await this.db.whiteboard_file_cache.where('whiteboardId').anyOf(ids).delete();
        }
      }
      // Anggota lain tidak relevan lagi; baris keanggotaan saya tetap sebagai penanda keluar.
      const others = (
        await this.db.rows('space_members').where('space_id').equals(spaceId).toArray()
      )
        .filter((m) => m.user_id !== me)
        .map((m) => m.id);
      await this.db.rows('space_members').bulkDelete(others);
      return dropped;
    });
  }

  private emitSpace(event: SpaceEvent): void {
    for (const listener of this.spaceListeners) listener(event);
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
