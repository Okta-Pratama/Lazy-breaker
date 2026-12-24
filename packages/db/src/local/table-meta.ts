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
  /**
   * Kunci alami (unique constraint selain id). Baris dengan kunci alami mendapat UUID v5
   * deterministik dari kunci itu, sehingga dua perangkat yang membuat baris "yang sama" secara
   * offline menghasilkan id yang sama → upsert menggabungkan, bukan ditolak sebagai duplikat
   * (01-arsitektur §4.2, §4.4). `null` = tidak ada kunci alami untuk baris ini (id acak).
   */
  naturalKey?: (row: Record<string, unknown>) => readonly unknown[] | null;
  /**
   * Kolom yang boleh diubah klien pada mode `update`; kosong = seluruh baris. coach_reports ditulis
   * Edge Function: pengguna hanya mengubah status & saran, jadi metrik/teks AI tidak dikirim ulang
   * (lebih kecil, dan tidak menimpa isi laporan dengan salinan lokal yang mungkin lama).
   */
  updateColumns?: readonly string[];
}

const noSoftDelete = new Set<SyncTableName>([
  'profiles',
  'user_settings',
  'app_usage_daily',
  'guard_events',
  'wake_logs',
  // Riwayat ruang tim: hanya ditambah oleh trigger server, tidak pernah dihapus/di-push klien.
  'space_activity',
]);
/** quota_ledger: alasan harian (satu baris per hari per alasan, 02-database §4). */
const dailyLedgerReasons = new Set([
  'base',
  'earned_productive',
  'bonus_wake',
  'bonus_sleep',
  'bonus_streak',
  'rollover',
  'penalty_overuse',
  'penalty_sleep_violation',
  'penalty_missed_event',
  'penalty_guard_off',
]);

const naturalKeys: Partial<Record<SyncTableName, NonNullable<TableMeta['naturalKey']>>> = {
  reading_progress: (r) => [r.user_id, r.book_id],
  event_exceptions: (r) => [r.event_id, r.occurrence_date],
  whiteboard_files: (r) => [r.whiteboard_id, r.excalidraw_file_id],
  whiteboard_frames: (r) => [r.whiteboard_id, r.element_id],
  space_meeting_replies: (r) => [r.meeting_id, r.user_id],
  guard_apps: (r) => [r.device_id, r.app_id],
  app_usage_daily: (r) => [r.device_id, r.usage_date, r.app_id],
  checkins: (r) =>
    r.source === 'prayer' || r.source === 'wake'
      ? [r.user_id, r.source, r.prayer ?? '', r.occurrence_date]
      : [r.event_id, r.occurrence_date],
  // Keuangan (12 §3–§4): satu gaji per periode; satu penutupan per (pos, periode).
  finance_incomes: (r) => (r.kind === 'salary' ? [r.user_id, 'salary', r.period_start] : null),
  finance_transfers: (r) =>
    r.kind === 'rollover' ? [r.user_id, 'rollover', r.from_pocket_id, r.period_start] : null,
  quota_ledger: (r) => {
    if (typeof r.reason === 'string' && dailyLedgerReasons.has(r.reason)) {
      return [r.user_id, r.reason, r.ledger_date];
    }
    return r.ref_id ? [r.user_id, r.reason, r.ref_id] : null;
  },
};

// space_members: anggota hanya masuk lewat RPC undangan (tanpa policy INSERT, About #94); klien
// hanya mengubah peran / mengeluarkan anggota.
const updateOnly = new Set<SyncTableName>(['profiles', 'coach_reports', 'space_members']);

const updateColumns: Partial<Record<SyncTableName, readonly string[]>> = {
  coach_reports: ['status', 'suggestions', 'updated_at', 'deleted_at'],
};

export const tableMeta = Object.fromEntries(
  syncTableNames.map((table) => [
    table,
    {
      pk: table === 'user_settings' ? 'user_id' : 'id',
      softDelete: !noSoftDelete.has(table),
      pushMode: updateOnly.has(table) ? 'update' : 'upsert',
      naturalKey: naturalKeys[table],
      updateColumns: updateColumns[table],
    } satisfies TableMeta,
  ]),
) as Record<SyncTableName, TableMeta>;

/**
 * Urutan push = urutan migration (induk sebelum anak), supaya foreign key komposit
 * tidak menolak baris anak yang induknya dibuat offline pada saat yang sama.
 */
export const pushOrder: readonly SyncTableName[] = syncTableNames;
