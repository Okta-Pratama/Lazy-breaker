import { syncTableNames, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import Dexie, { type Table } from 'dexie';
import { tableMeta } from './table-meta';

/** Tabel yang ditambahkan setelah versi 1 (didefinisikan di versi Dexie masing-masing). */
const laterTables = new Set<SyncTableName>([
  'spaces',
  'space_members',
  'card_comments',
  'card_attachments',
  'space_projects',
  'space_money',
  'space_activity',
  'finance_goals',
  'finance_pockets',
  'finance_incomes',
  'finance_expenses',
  'finance_transfers',
  'whiteboard_frames',
  'space_meetings',
  'space_meeting_replies',
  'notebooks',
  'notebook_pages',
  'design_components',
]);
/** Tabel isi ruang yang sudah ada di versi 1 dan mendapat index space_id di versi 2. */
const v2InSpaceTables: readonly SyncTableName[] = [
  'boards',
  'board_columns',
  'cards',
  'whiteboards',
  'whiteboard_files',
  'activity_sessions',
];
/** Tabel isi ruang (punya kolom space_id). */
export const inSpaceTables = new Set<SyncTableName>([
  ...v2InSpaceTables,
  'whiteboard_frames',
  'card_comments',
  'card_attachments',
  'space_projects',
  'space_money',
  'space_activity',
  'space_meetings',
  'space_meeting_replies',
  'notebooks',
  'notebook_pages',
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

/**
 * Coretan whiteboard yang belum tersimpan di server (About #79). Terpisah dari baris
 * `whiteboards` supaya tarikan sync tidak pernah menimpa isi yang sedang disunting.
 */
export interface WhiteboardDraft {
  id: string;
  scene: unknown;
  /** Versi server tempat draf ini berangkat; dikirim sebagai base version ke RPC. */
  baseVersion: number;
  /** Naik setiap autosave; dipakai untuk tahu apakah draf berubah selama simpan ke server. */
  revision: number;
  updatedAt: string;
}

/** Isi .blb terakhir yang diketahui dari server: dasar (base) gabung per elemen & buka offline. */
export interface WhiteboardSceneCache {
  id: string;
  version: number;
  scenePath: string | null;
  scene: unknown;
}

/** Gambar whiteboard (dataURL) untuk dibuka offline; diisi di Fase 5D. */
export interface WhiteboardFileCache {
  key: string;
  whiteboardId: string;
  fileId: string;
  mimeType: string;
  dataURL: string;
  cachedAt: string;
}

/** Gambar bingkai (sampul kartu) untuk tampil offline; satu entri per bingkai & tema. */
export interface WhiteboardFrameCache {
  /** `{frameId}:light` / `{frameId}:dark`. */
  key: string;
  frameId: string;
  hash: string;
  sceneVersion: number;
  blob: Blob;
}

/** Gambar buku sendiri. `pending` = dibuat di perangkat ini dan belum sampai ke server. */
export interface NotebookFileCache {
  /** Path di bucket `notebook-files`. */
  path: string;
  notebookId: string;
  blob: Blob;
  pending: 0 | 1;
}

export interface KvEntry {
  key: string;
  value: unknown;
}

/** Ada setelah semua tabel pernah selesai diunduh di perangkat ini. */
const PULLED_ONCE_KEY = 'sync.pulled-once';

/**
 * Data akun sudah lengkap di perangkat ini? Sebelum itu angka di layar masih salah (mis. "Sisa
 * Rp0"), jadi layar menunggu dulu (About #199).
 */
export async function hasPulledOnce(db: LazyBreakerDb): Promise<boolean> {
  return (await db.kv.get(PULLED_ONCE_KEY)) !== undefined;
}

export async function markPulledOnce(db: LazyBreakerDb): Promise<void> {
  if (!(await hasPulledOnce(db))) await db.kv.put({ key: PULLED_ONCE_KEY, value: true });
}

/** Kapan unduhan terakhir selesai (ISO). Disimpan supaya tetap diketahui saat dibuka offline. */
const LAST_SYNCED_KEY = 'sync.last-at';

export async function readLastSynced(db: LazyBreakerDb): Promise<string | null> {
  const value = (await db.kv.get(LAST_SYNCED_KEY))?.value;
  return typeof value === 'string' ? value : null;
}

export async function writeLastSynced(db: LazyBreakerDb, at: string): Promise<void> {
  await db.kv.put({ key: LAST_SYNCED_KEY, value: at });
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
  whiteboard_drafts!: Table<WhiteboardDraft, string>;
  whiteboard_scene_cache!: Table<WhiteboardSceneCache, string>;
  whiteboard_file_cache!: Table<WhiteboardFileCache, string>;
  whiteboard_frame_cache!: Table<WhiteboardFrameCache, string>;
  notebook_files!: Table<NotebookFileCache, string>;

  constructor(name = 'lazy-breaker') {
    super(name);
    const stores: Record<string, string> = {
      outbox: '++seq, &[table+rowId], table',
      outbox_dead: '++seq, table',
      sync_cursors: 'table',
      kv: 'key',
    };
    for (const table of syncTableNames) {
      if (laterTables.has(table)) continue;
      const pk = tableMeta[table].pk;
      stores[table] = pk === 'id' ? 'id, updated_at, user_id' : `${pk}, updated_at`;
    }
    this.version(1).stores(stores);
    // Versi 2 (Fase 4, About #72): tabel ruang + index space_id di tabel isi ruang. Baris lama
    // ditarik ulang dengan space_id karena backfill server memperbarui updated_at-nya.
    this.version(2).stores({
      spaces: 'id, updated_at, user_id, kind',
      space_members: 'id, updated_at, user_id, space_id',
      ...Object.fromEntries(v2InSpaceTables.map((t) => [t, 'id, updated_at, user_id, space_id'])),
    });
    // Versi 3 (Fase 5, About #79): draf & cache isi whiteboard. Hanya lokal, tidak disinkronkan.
    this.version(3).stores({
      whiteboard_drafts: 'id',
      whiteboard_scene_cache: 'id',
      whiteboard_file_cache: 'key, whiteboardId',
    });
    // Versi 4 (Fase 5B, About #94): komentar kartu & riwayat ruang tim.
    this.version(4).stores({
      card_comments: 'id, updated_at, user_id, space_id, card_id',
      space_activity: 'id, updated_at, user_id, space_id, ref_id',
    });
    // Versi 5 (Fase 5D, About #112): Keuangan pribadi.
    this.version(5).stores({
      finance_goals: 'id, updated_at, user_id',
      finance_pockets: 'id, updated_at, user_id, parent_id',
      finance_incomes: 'id, updated_at, user_id, period_start',
      finance_expenses: 'id, updated_at, user_id, pocket_id, spent_at',
      finance_transfers: 'id, updated_at, user_id, period_start',
    });
    // Versi 6 (About #176): bingkai papan tulis sebagai sampul kartu.
    this.version(6).stores({
      whiteboard_frames: 'id, updated_at, user_id, space_id, whiteboard_id',
      whiteboard_frame_cache: 'key, frameId',
    });
    // Versi 7 (About #180): rapat tim dan jawabannya.
    this.version(7).stores({
      space_meetings: 'id, updated_at, user_id, space_id',
      space_meeting_replies: 'id, updated_at, user_id, space_id, meeting_id',
    });
    // Versi 8 (About #182): buku sendiri dan halamannya.
    this.version(8).stores({
      notebooks: 'id, updated_at, user_id, space_id',
      notebook_pages: 'id, updated_at, user_id, space_id, notebook_id',
    });
    // Versi 9 (About #182): gambar buku sendiri, supaya bisa ditambah dan dilihat tanpa internet.
    this.version(9).stores({ notebook_files: 'path, notebookId, pending' });
    // Versi 10 (About #192): Komponen saya.
    this.version(10).stores({ design_components: 'id, updated_at, user_id' });
    // Versi 11 (About #199): perangkat yang datanya sudah ada sebelum penanda ini dianggap sudah
    // lengkap, supaya tetap bisa dibuka tanpa internet.
    this.version(11)
      .stores({})
      .upgrade(async (tx) => {
        if ((await tx.table('profiles').count()) > 0) {
          await tx.table('kv').put({ key: PULLED_ONCE_KEY, value: true });
        }
      });
    // Versi 12 (About #249): lampiran tugas.
    this.version(12).stores({
      card_attachments: 'id, updated_at, user_id, space_id, card_id',
    });
    // Versi 13 (About #251): keuangan tim.
    this.version(13).stores({
      space_projects: 'id, updated_at, user_id, space_id',
      space_money: 'id, updated_at, user_id, space_id, project_id',
    });
  }

  /** Akses bertipe ke tabel data yang disinkronkan. */
  rows<T extends SyncTableName>(table: T): Table<RowOf<T>, string> {
    return this.table(table);
  }
}
