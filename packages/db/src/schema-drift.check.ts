/**
 * Pemeriksaan saat `pnpm typecheck`: skema Zod di packages/core harus sama dengan database.
 * Jika migration menambah tabel/kolom tanpa memperbarui Zod (atau sebaliknya), typecheck gagal
 * dan menyebut tabel yang berbeda. Jalankan `pnpm db:types` setelah setiap migration.
 */
import type { OnlineRowOf, OnlineTableName, RowOf, SyncTableName } from '@lazy-breaker/core';
import type { Database } from './database.types';

type Tables = Database['public']['Tables'];
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Assert<T extends true> = T;

/** Tabel yang disinkronkan + tabel khusus online == daftar tabel di database. */
export type TablesMatch = Assert<Equal<keyof Tables, SyncTableName | OnlineTableName>>;

/** Nama tabel yang kolomnya berbeda antara Zod dan database (harus `never`). */
type ColumnDrift = {
  [T in SyncTableName]: Equal<keyof RowOf<T>, keyof Tables[T]['Row']> extends true ? never : T;
}[SyncTableName];

export type ColumnsMatch = Assert<Equal<ColumnDrift, never>>;

/** Sama untuk tabel khusus online (`book_catalog`, `app_admins`). */
type OnlineColumnDrift = {
  [T in OnlineTableName]: Equal<keyof OnlineRowOf<T>, keyof Tables[T]['Row']> extends true
    ? never
    : T;
}[OnlineTableName];

export type OnlineColumnsMatch = Assert<Equal<OnlineColumnDrift, never>>;
