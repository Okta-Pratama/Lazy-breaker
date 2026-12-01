import { syncTableNames, type SyncTableName } from '@lazy-breaker/core';

export interface TableMeta {
  /** Kolom primary key. `user_settings` memakai user_id; lainnya id. */
  pk: 'id' | 'user_id';
  /** Punya kolom deleted_at (tabel log yang hanya ditambah tidak punya). */
  softDelete: boolean;
  /**
   * `upsert` = INSERT … ON CONFLICT (butuh policy INSERT).
   * `update` = PATCH baris yang sudah ada: profiles (dibuat trigger pendaftaran) dan
   * coach_reports (dibuat Edge Function); keduanya tidak punya policy INSERT.
   */
  pushMode: 'upsert' | 'update';
}

const noSoftDelete = new Set<SyncTableName>([
  'profiles',
  'user_settings',
  'app_usage_daily',
  'guard_events',
  'wake_logs',
]);
const updateOnly = new Set<SyncTableName>(['profiles', 'coach_reports']);

export const tableMeta = Object.fromEntries(
  syncTableNames.map((table) => [
    table,
    {
      pk: table === 'user_settings' ? 'user_id' : 'id',
      softDelete: !noSoftDelete.has(table),
      pushMode: updateOnly.has(table) ? 'update' : 'upsert',
    } satisfies TableMeta,
  ]),
) as Record<SyncTableName, TableMeta>;

/**
 * Urutan push = urutan migration (induk sebelum anak), supaya foreign key komposit
 * tidak menolak baris anak yang induknya dibuat offline pada saat yang sama.
 */
export const pushOrder: readonly SyncTableName[] = syncTableNames;
