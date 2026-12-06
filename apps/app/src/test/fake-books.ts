import type { BookCatalogInput, BookCatalogRow, BookFileFormat } from '@lazy-breaker/core';
import { BookStorageError, type BookCatalog, type BookStorage } from '@lazy-breaker/db';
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

export class FakeCatalog implements BookCatalog {
  rows: BookCatalogRow[] = [];
  admin = false;

  list(): Promise<BookCatalogRow[]> {
    return Promise.resolve(this.rows.filter((r) => r.deleted_at === null));
  }

  isAdmin(): Promise<boolean> {
    return Promise.resolve(this.admin);
  }

  create(input: BookCatalogInput): Promise<BookCatalogRow> {
    const stamp = '2026-12-06T00:00:00.000Z';
    const row: BookCatalogRow = {
      ...input,
      id: crypto.randomUUID(),
      language: 'id',
      created_by: null,
      created_at: stamp,
      updated_at: stamp,
      deleted_at: null,
    };
    this.rows.push(row);
    return Promise.resolve(row);
  }

  update(id: string, input: BookCatalogInput): Promise<BookCatalogRow> {
    const index = this.rows.findIndex((r) => r.id === id);
    const current = this.rows[index];
    if (!current) return Promise.reject(new Error('not found'));
    const row = { ...current, ...input };
    this.rows[index] = row;
    return Promise.resolve(row);
  }

  remove(id: string): Promise<void> {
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
