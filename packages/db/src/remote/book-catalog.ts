import {
  bookCatalogInputSchema,
  bookCatalogRowSchema,
  type BookCatalogInput,
  type BookCatalogRow,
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

/** Katalog buku bersama + status admin. Khusus online (tidak lewat sync engine). */
export interface BookCatalog {
  list(): Promise<BookCatalogRow[]>;
  isAdmin(): Promise<boolean>;
  create(input: BookCatalogInput): Promise<BookCatalogRow>;
  update(id: string, input: BookCatalogInput): Promise<BookCatalogRow>;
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

  async create(input: BookCatalogInput): Promise<BookCatalogRow> {
    const values = bookCatalogInputSchema.parse(input);
    const row = unwrap(await this.client.from('book_catalog').insert(values).select().single());
    return bookCatalogRowSchema.parse(row);
  }

  async update(id: string, input: BookCatalogInput): Promise<BookCatalogRow> {
    const values = bookCatalogInputSchema.parse(input);
    const row = unwrap(
      await this.client.from('book_catalog').update(values).eq('id', id).select().single(),
    );
    return bookCatalogRowSchema.parse(row);
  }

  async remove(id: string): Promise<void> {
    // Soft delete: buku yang sudah ditambahkan pengguna dari katalog tetap bisa dibuka.
    const reply = await this.client
      .from('book_catalog')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);
    if (reply.error) unwrap(reply);
  }
}
