import {
  bookCatalogCreateSchema,
  bookCatalogRowSchema,
  bookCatalogUpdateSchema,
  type BookCatalogCreate,
  type BookCatalogRow,
  type BookCatalogUpdate,
} from '@lazy-breaker/core';
import { GatewayNetworkError } from '../sync/gateway';
import type { LbSupabaseClient } from './supabase-client';

export class CatalogError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'CatalogError';
  }
}

/** Kode Postgres saat RLS menolak; untuk katalog artinya admin perlu memasukkan password lagi. */
export const RLS_DENIED = '42501';

/**
 * Katalog buku bersama + status admin. Khusus online (tidak lewat sync engine). Tulis butuh
 * admin yang memasukkan password dalam 15 menit terakhir (About #64).
 */
export interface BookCatalog {
  list(): Promise<BookCatalogRow[]>;
  isAdmin(): Promise<boolean>;
  create(input: BookCatalogCreate): Promise<BookCatalogRow>;
  update(id: string, input: BookCatalogUpdate): Promise<BookCatalogRow>;
  remove(id: string): Promise<void>;
}

interface Reply<T> {
  data: T | null;
  error: { code?: string; message: string } | null;
  status: number;
}

function unwrap<T>(reply: Reply<T>): T {
  if (reply.error) {
    if (reply.status === 0) throw new GatewayNetworkError(reply.error.message);
    throw new CatalogError(reply.error.code ?? String(reply.status), reply.error.message);
  }
  if (reply.data === null) throw new CatalogError('empty', 'Server tidak mengembalikan data');
  return reply.data;
}

export class SupabaseBookCatalog implements BookCatalog {
  constructor(private readonly client: LbSupabaseClient) {}

  async list(): Promise<BookCatalogRow[]> {
    const rows = unwrap(
      await this.client
        .from('book_catalog')
        .select('*')
        .is('deleted_at', null)
        .order('title', { ascending: true }),
    );
    // Baris yang tidak lolos validasi dilewati, bukan menggagalkan seluruh katalog.
    return rows.flatMap((row) => {
      const parsed = bookCatalogRowSchema.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    });
  }

  async isAdmin(): Promise<boolean> {
    const value: unknown = unwrap(await this.client.rpc('is_app_admin'));
    return value === true;
  }

  async create(input: BookCatalogCreate): Promise<BookCatalogRow> {
    const values = bookCatalogCreateSchema.parse(input);
    const row = unwrap(await this.client.from('book_catalog').insert(values).select().single());
    return bookCatalogRowSchema.parse(row);
  }

  async update(id: string, input: BookCatalogUpdate): Promise<BookCatalogRow> {
    const values = bookCatalogUpdateSchema.parse(input);
    const rows = unwrap(
      await this.client.from('book_catalog').update(values).eq('id', id).select(),
    );
    return bookCatalogRowSchema.parse(changedRow(rows));
  }

  async remove(id: string): Promise<void> {
    // Soft delete: buku yang sudah ditambahkan pengguna dari katalog tetap bisa dibuka.
    const rows = unwrap(
      await this.client
        .from('book_catalog')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .select('id'),
    );
    changedRow(rows);
  }
}

/**
 * RLS menolak UPDATE tanpa error: barisnya hanya "tidak terlihat", jadi 0 baris berubah. Admin
 * melihat semua baris katalog, sehingga 0 baris berarti konfirmasi password sudah kedaluwarsa.
 */
function changedRow<T>(rows: T[]): T {
  const [row] = rows;
  if (row === undefined) {
    throw new CatalogError(RLS_DENIED, 'Perubahan katalog ditolak: konfirmasi password admin');
  }
  return row;
}
