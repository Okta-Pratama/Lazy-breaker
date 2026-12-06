import { deterministicId, rowSchemas, type RowOf, type SyncTableName } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '../local/database';
import { enqueue } from '../local/outbox';
import { tableMeta } from '../local/table-meta';

type SystemColumn = 'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at';

export type CreateInput<T extends SyncTableName> = Omit<RowOf<T>, SystemColumn>;
export type UpdatePatch<T extends SyncTableName> = Partial<Omit<RowOf<T>, SystemColumn>>;

export interface RepositoryDeps {
  now: () => number;
  newId: (nowMs: number) => string;
  /** Id pengguna yang sedang masuk. */
  userId: () => string;
}

export interface CreateOptions {
  /**
   * Id yang sudah dipilih pemanggil, mis. buku yang file-nya diunggah lebih dulu ke
   * `{user}/{id}.pdf`. Diabaikan untuk tabel ber-kunci alami (id deterministik).
   */
  id?: string;
}

export interface Repository<T extends SyncTableName> {
  create(input: CreateInput<T>, options?: CreateOptions): Promise<RowOf<T>>;
  update(id: string, patch: UpdatePatch<T>): Promise<RowOf<T>>;
  softDelete(id: string): Promise<void>;
  /** Baris yang sudah dihapus (soft delete) dianggap tidak ada. */
  get(id: string): Promise<RowOf<T> | undefined>;
  list(filter?: (row: RowOf<T>) => boolean): Promise<RowOf<T>[]>;
}

/** Data yang akan disimpan tidak lolos skema Zod; `fields` berisi nama kolom yang salah. */
export class RepositoryValidationError extends Error {
  constructor(
    readonly table: SyncTableName,
    readonly fields: string[],
    message: string,
  ) {
    super(message);
    this.name = 'RepositoryValidationError';
  }
}

export class RepositoryNotFoundError extends Error {
  constructor(table: SyncTableName, id: string) {
    super(`${table} ${id} tidak ditemukan`);
    this.name = 'RepositoryNotFoundError';
  }
}

type AnyRow = Record<string, unknown>;

/**
 * Akses data offline-first untuk satu tabel: tulis ke Dexie + antre di outbox dalam
 * SATU transaksi, lalu sync engine yang mengirimnya. Mirip Eloquent model, tetapi lokal.
 */
export function createRepository<T extends SyncTableName>(
  db: LazyBreakerDb,
  table: T,
  deps: RepositoryDeps,
): Repository<T> {
  const meta = tableMeta[table];
  const schema = rowSchemas[table];
  const store = db.table<AnyRow, string>(table);
  const isLive = (row: AnyRow | undefined): row is AnyRow =>
    row !== undefined && (!meta.softDelete || row.deleted_at === null);

  function validate(row: AnyRow): RowOf<T> {
    const result = schema.safeParse(row);
    if (!result.success) {
      const fields = [...new Set(result.error.issues.map((i) => String(i.path[0] ?? '')))];
      throw new RepositoryValidationError(table, fields, result.error.message);
    }
    return result.data as RowOf<T>;
  }

  async function write(row: RowOf<T>, nowMs: number): Promise<RowOf<T>> {
    const id = String((row as AnyRow)[meta.pk]);
    await db.transaction('rw', [store, db.outbox], async () => {
      await store.put(row);
      await enqueue(db, table, id, nowMs);
    });
    return row;
  }

  async function update(id: string, patch: AnyRow): Promise<RowOf<T>> {
    const existing = await store.get(id);
    if (!isLive(existing)) throw new RepositoryNotFoundError(table, id);
    const nowMs = deps.now();
    return write(
      validate({ ...existing, ...patch, updated_at: new Date(nowMs).toISOString() }),
      nowMs,
    );
  }

  return {
    async create(input, options) {
      const nowMs = deps.now();
      const stamp = new Date(nowMs).toISOString();
      const row: AnyRow = {
        ...(input as AnyRow),
        user_id: deps.userId(),
        created_at: stamp,
        updated_at: stamp,
      };
      if (meta.pk === 'id') {
        const natural = meta.naturalKey?.(row);
        row.id = natural
          ? deterministicId([table, ...natural.map(String)])
          : (options?.id ?? deps.newId(nowMs));
      }
      if (meta.softDelete) row.deleted_at = null;
      return write(validate(row), nowMs);
    },

    update: (id, patch) => update(id, patch),

    async softDelete(id) {
      if (!meta.softDelete) throw new Error(`${table} tidak mendukung hapus (tanpa deleted_at)`);
      await update(id, { deleted_at: new Date(deps.now()).toISOString() });
    },

    async get(id) {
      const row = await store.get(id);
      return isLive(row) ? (row as RowOf<T>) : undefined;
    },

    async list(filter) {
      const rows = (await store.toArray()).filter(isLive) as RowOf<T>[];
      return filter ? rows.filter(filter) : rows;
    },
  };
}
