import { syncTableNames, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import Dexie, { type Table } from 'dexie';
import { tableMeta } from './table-meta';

/** Satu perubahan lokal yang menunggu dikirim ke server. */
export interface OutboxEntry {
  seq?: number;
  table: SyncTableName;
  rowId: string;
  createdAt: string;
  attempts: number;
  /** Naik setiap kali baris yang sama diubah lagi sebelum terkirim. */
  revision: number;
  lastError?: string;
}

/** Perubahan yang ditolak server secara permanen (RLS, validasi). Ditampilkan di Pengaturan › Sinkronisasi. */
export interface DeadEntry {
  seq?: number;
  table: SyncTableName;
  rowId: string;
  payload: Record<string, unknown>;
  code: string;
  message: string;
  failedAt: string;
}

export interface SyncCursor {
  table: SyncTableName;
  updatedAt: string;
  id: string;
}

export interface KvEntry {
  key: string;
  value: unknown;
}

/**
 * Database lokal (IndexedDB lewat Dexie). Analoginya: cache tabel Supabase di perangkat,
 * ditambah antrean perubahan (outbox) seperti job queue di Laravel.
 */
export class LazyBreakerDb extends Dexie {
  outbox!: Table<OutboxEntry, number>;
  outbox_dead!: Table<DeadEntry, number>;
  sync_cursors!: Table<SyncCursor, SyncTableName>;
  kv!: Table<KvEntry, string>;

  constructor(name = 'lazy-breaker') {
    super(name);
    const stores: Record<string, string> = {
      outbox: '++seq, &[table+rowId], table',
      outbox_dead: '++seq, table',
      sync_cursors: 'table',
      kv: 'key',
    };
    for (const table of syncTableNames) {
      const pk = tableMeta[table].pk;
      stores[table] = pk === 'id' ? 'id, updated_at, user_id' : `${pk}, updated_at`;
    }
    this.version(1).stores(stores);
  }

  /** Akses bertipe ke tabel data yang disinkronkan. */
  rows<T extends SyncTableName>(table: T): Table<RowOf<T>, string> {
    return this.table(table);
  }
}
