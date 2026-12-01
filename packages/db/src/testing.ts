import type { SyncTableName } from '@lazy-breaker/core';
import type { TableMeta } from './local/table-meta';
import {
  GatewayNetworkError,
  type PullCursor,
  type PushResult,
  type RemoteGateway,
  type Row,
} from './sync/gateway';

/**
 * Server palsu di memori untuk tes. Meniru perilaku Supabase yang penting bagi sync:
 * trigger `updated_at`, RLS `user_id = auth.uid()`, index unik "satu sesi berjalan",
 * jaringan putus, dan error sementara.
 */
export class FakeGateway implements RemoteGateway {
  pushCalls = 0;
  private readonly tables = new Map<SyncTableName, Map<string, Row>>();
  private readonly userId: string;
  private clockMs = Date.UTC(2030, 0, 1);
  private frozen = false;
  private online = true;
  private transientOnce = false;

  constructor(options: { userId: string }) {
    this.userId = options.userId;
  }

  setOnline(online: boolean): void {
    this.online = online;
  }

  /** Semua penulisan berikutnya mendapat updated_at yang sama persis. */
  freezeClock(): void {
    this.frozen = true;
  }

  failTransientOnce(): void {
    this.transientOnce = true;
  }

  /** Tulis langsung di server, seolah dari perangkat lain. */
  serverWrite(table: SyncTableName, row: Row, pk: 'id' | 'user_id' = 'id'): void {
    this.store(table).set(String(row[pk]), { ...row, updated_at: this.tick() });
  }

  /**
   * Transaksi yang commit terlambat: baris baru terlihat dengan `updated_at` yang LEBIH LAMA
   * dari baris yang sudah ditarik perangkat lain (urutan commit ≠ urutan now()).
   */
  serverWriteLate(table: SyncTableName, row: Row, ageMs: number): void {
    const stamp = new Date(this.clockMs - ageMs).toISOString();
    this.store(table).set(String(row.id), { ...row, updated_at: stamp });
  }

  get(table: SyncTableName, id: string): Row | undefined {
    return this.tables.get(table)?.get(id);
  }

  rows(table: SyncTableName): Row[] {
    return [...this.store(table).values()];
  }

  push(table: SyncTableName, rows: Row[], meta: TableMeta): Promise<PushResult[]> {
    if (!this.online) return Promise.reject(new GatewayNetworkError());
    this.pushCalls += 1;
    if (this.transientOnce) {
      this.transientOnce = false;
      return Promise.resolve(
        rows.map((r) => ({
          id: String(r[meta.pk]),
          ok: false as const,
          permanent: false,
          code: '503',
          message: 'Service Unavailable',
        })),
      );
    }
    const store = this.store(table);
    const results = rows.map((row): PushResult => {
      const id = String(row[meta.pk]);
      const owner = table === 'profiles' ? row.id : row.user_id;
      if (owner !== this.userId) {
        return { id, ok: false, permanent: true, code: '42501', message: 'row-level security' };
      }
      if (meta.pushMode === 'update' && !store.has(id)) {
        return { id, ok: false, permanent: true, code: 'PGRST116', message: 'not found' };
      }
      if (table === 'activity_sessions' && row.ended_at === null && row.deleted_at === null) {
        const clash = [...store.values()].some(
          (s) =>
            s.id !== id &&
            s.user_id === row.user_id &&
            s.ended_at === null &&
            s.deleted_at === null,
        );
        if (clash) {
          return {
            id,
            ok: false,
            permanent: true,
            code: '23505',
            message: 'activity_sessions_one_running',
          };
        }
      }
      store.set(id, { ...row, updated_at: this.tick() });
      return { id, ok: true };
    });
    return Promise.resolve(results);
  }

  pullSince(
    table: SyncTableName,
    cursor: PullCursor | null,
    limit: number,
    meta: TableMeta,
  ): Promise<Row[]> {
    if (!this.online) return Promise.reject(new GatewayNetworkError());
    const key = (r: Row) => [String(r.updated_at), String(r[meta.pk])] as const;
    const after = (r: Row) => {
      if (!cursor) return true;
      const [u, id] = key(r);
      return u > cursor.updatedAt || (u === cursor.updatedAt && id > cursor.id);
    };
    const sorted = this.rows(table)
      .filter(after)
      .sort((a, b) => {
        const [ua, ia] = key(a);
        const [ub, ib] = key(b);
        return ua === ub ? ia.localeCompare(ib) : ua.localeCompare(ub);
      });
    return Promise.resolve(sorted.slice(0, limit));
  }

  private store(table: SyncTableName): Map<string, Row> {
    let store = this.tables.get(table);
    if (!store) {
      store = new Map();
      this.tables.set(table, store);
    }
    return store;
  }

  private tick(): string {
    if (!this.frozen) this.clockMs += 1;
    return new Date(this.clockMs).toISOString();
  }
}
