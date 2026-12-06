import type {
  BookCatalogCreate,
  BookCatalogRow,
  BookCatalogUpdate,
  BookFileFormat,
} from '@lazy-breaker/core';
import {
  BookStorageError,
  CatalogError,
  RLS_DENIED,
  type BookCatalog,
  type BookStorage,
} from '@lazy-breaker/db';
import type { BookServices } from '@/app/data/services';

/** Storage di memori. `failNext` membuat operasi berikutnya gagal (offline, terlalu besar, …). */
export class FakeBookStorage implements BookStorage {
  readonly files = new Map<string, Blob>();
  readonly covers = new Map<string, Blob>();
  readonly calls: string[] = [];
  failNext: BookStorageError | null = null;

  private maybeFail(): void {
    const error = this.failNext;
    if (error) {
      this.failNext = null;
      throw error;
    }
  }

  uploadBook(path: string, file: Blob, format: BookFileFormat): Promise<void> {
    this.calls.push(`uploadBook ${path} ${format}`);
    this.maybeFail();
    this.files.set(path, file);
    return Promise.resolve();
  }

  uploadCover(path: string, image: Blob): Promise<void> {
    this.calls.push(`uploadCover ${path}`);
    this.maybeFail();
    this.covers.set(path, image);
    return Promise.resolve();
  }

  downloadBook(path: string): Promise<Blob> {
    this.calls.push(`downloadBook ${path}`);
    this.maybeFail();
    const file = this.files.get(path);
    if (!file) return Promise.reject(new BookStorageError('not-found', 'Object not found'));
    return Promise.resolve(file);
  }

  coverUrl(path: string): Promise<string> {
    return Promise.resolve(`https://storage.test/${path}`);
  }

  remove({ files = [], covers = [] }: { files?: string[]; covers?: string[] }): Promise<void> {
    this.calls.push(`remove ${[...files, ...covers].join(',')}`);
    for (const path of files) this.files.delete(path);
    for (const path of covers) this.covers.delete(path);
    return Promise.resolve();
  }
}

/**
 * Katalog di memori. Seperti server (About #64), tulis hanya boleh oleh admin yang sudah
 * "memasukkan password": tes menyetel `confirmed` lewat FakeAuth.signIn (lihat books.test).
 */
export class FakeCatalog implements BookCatalog {
  rows: BookCatalogRow[] = [];
  admin = false;
  confirmed = false;

  private denied(): CatalogError | null {
    return this.admin && this.confirmed ? null : new CatalogError(RLS_DENIED, 'RLS');
  }

  list(): Promise<BookCatalogRow[]> {
    return Promise.resolve(this.rows.filter((r) => r.deleted_at === null));
  }

  isAdmin(): Promise<boolean> {
    return Promise.resolve(this.admin);
  }

  create(input: BookCatalogCreate): Promise<BookCatalogRow> {
    const denied = this.denied();
    if (denied) return Promise.reject(denied);
    const stamp = '2026-12-06T00:00:00.000Z';
    const row: BookCatalogRow = {
      ...input,
      created_by: null,
      created_at: stamp,
      updated_at: stamp,
      deleted_at: null,
    };
    this.rows.push(row);
    return Promise.resolve(row);
  }

  update(id: string, input: BookCatalogUpdate): Promise<BookCatalogRow> {
    const denied = this.denied();
    if (denied) return Promise.reject(denied);
    const index = this.rows.findIndex((r) => r.id === id);
    const current = this.rows[index];
    if (!current) return Promise.reject(new Error('not found'));
    const row = { ...current, ...input };
    this.rows[index] = row;
    return Promise.resolve(row);
  }

  remove(id: string): Promise<void> {
    const denied = this.denied();
    if (denied) return Promise.reject(denied);
    this.rows = this.rows.map((r) =>
      r.id === id ? { ...r, deleted_at: '2026-12-06T00:00:00.000Z' } : r,
    );
    return Promise.resolve();
  }
}

export function createFakeBookServices(): BookServices & {
  storage: FakeBookStorage;
  catalog: FakeCatalog;
} {
  return { storage: new FakeBookStorage(), catalog: new FakeCatalog() };
}
