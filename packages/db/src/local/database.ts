import { syncTableNames, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import Dexie, { type Table } from 'dexie';
import { tableMeta } from './table-meta';

/** Tabel yang baru ada sejak Dexie versi 2. */
const spaceTables = new Set<SyncTableName>(['spaces', 'space_members']);
/** Tabel isi ruang (punya kolom space_id). */
export const inSpaceTables = new Set<SyncTableName>([
  'boards',
  'board_columns',
  'cards',
  'whiteboards',
  'whiteboard_files',
  'activity_sessions',
]);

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
      if (spaceTables.has(table)) continue;
      const pk = tableMeta[table].pk;
      stores[table] = pk === 'id' ? 'id, updated_at, user_id' : `${pk}, updated_at`;
    }
    this.version(1).stores(stores);
    // Versi 2 (Fase 4, About #72): tabel ruang + index space_id di tabel isi ruang. Baris lama
    // ditarik ulang dengan space_id karena backfill server memperbarui updated_at-nya.
    this.version(2).stores({
      spaces: 'id, updated_at, user_id, kind',
      space_members: 'id, updated_at, user_id, space_id',
      ...Object.fromEntries(
        [...inSpaceTables].map((t) => [t, 'id, updated_at, user_id, space_id']),
      ),
    });
  }

  /** Akses bertipe ke tabel data yang disinkronkan. */
  rows<T extends SyncTableName>(table: T): Table<RowOf<T>, string> {
    return this.table(table);
  }
}
