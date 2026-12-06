import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SupabaseBookCatalog, CatalogError } from '../../src/remote/book-catalog';
import { bookFilePath, BookStorageError, SupabaseBookStorage } from '../../src/remote/book-storage';
import type { Database } from '../../src/database.types';
import { createSupabaseClient, type LbSupabaseClient } from '../../src/remote/supabase-client';
import { readLocalSupabase } from './local-supabase';

/**
 * File buku (Storage) dan katalog bersama terhadap Supabase LOKAL.
 * Jalankan: `pnpm db:start && pnpm test:int`. Dilewati otomatis jika Supabase lokal mati.
 */
const local = readLocalSupabase();
const run = local ? describe : describe.skip;

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    get: (k: string) => Promise.resolve(map.get(k) ?? null),
    set: (k: string, v: string) => Promise.resolve(void map.set(k, v)),
    remove: (k: string) => Promise.resolve(void map.delete(k)),
  };
};

run('file buku & katalog di Supabase lokal', () => {
  const cfg = local ?? { url: '', anonKey: '', serviceKey: '' };
  const stamp = String(Date.now());
  let admin: ReturnType<typeof createClient<Database>>;
  const users: string[] = [];
  const uploaded: string[] = [];

  async function signedIn(name: string): Promise<{ id: string; client: LbSupabaseClient }> {
    const email = `${name}-${stamp}@test.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: 'rahasia-uji-123',
      email_confirm: true,
    });
    if (error) throw error;
    users.push(data.user.id);
    const client = createSupabaseClient({
      url: cfg.url,
      anonKey: cfg.anonKey,
      storage: memoryStorage(),
    });
    const login = await client.auth.signInWithPassword({ email, password: 'rahasia-uji-123' });
    if (login.error) throw login.error;
    return { id: data.user.id, client };
  }

  let a: { id: string; client: LbSupabaseClient };
  let b: { id: string; client: LbSupabaseClient };

  beforeAll(async () => {
    admin = createClient<Database>(cfg.url, cfg.serviceKey, { auth: { persistSession: false } });
    a = await signedIn('buku-a');
    b = await signedIn('buku-b');
  });

  afterAll(async () => {
    if (uploaded.length > 0) await admin.storage.from('book-files').remove(uploaded);
    await admin.from('book_catalog').delete().like('title', `%${stamp}%`);
    for (const id of users) await admin.auth.admin.deleteUser(id);
  });

  it('upload lalu unduh file buku sendiri', async () => {
    const storage = new SupabaseBookStorage(a.client);
    const path = bookFilePath(a.id, crypto.randomUUID(), 'pdf');
    uploaded.push(path);
    await storage.uploadBook(path, new Blob(['%PDF-1.4 isi uji']), 'pdf');
    const blob = await storage.downloadBook(path);
    expect(await blob.text()).toBe('%PDF-1.4 isi uji');
  });

  it('tidak bisa mengunduh file buku milik pengguna lain', async () => {
    const path = bookFilePath(a.id, crypto.randomUUID(), 'pdf');
    uploaded.push(path);
    await new SupabaseBookStorage(a.client).uploadBook(path, new Blob(['%PDF rahasia']), 'pdf');
    await expect(new SupabaseBookStorage(b.client).downloadBook(path)).rejects.toBeInstanceOf(
      BookStorageError,
    );
  });

  it('tidak bisa upload ke folder pengguna lain', async () => {
    const path = bookFilePath(a.id, crypto.randomUUID(), 'pdf');
    await expect(
      new SupabaseBookStorage(b.client).uploadBook(path, new Blob(['%PDF']), 'pdf'),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('pengguna biasa bisa membaca katalog tetapi tidak menulis', async () => {
    await admin
      .from('book_catalog')
      .insert({ title: `Katalog ${stamp}`, external_url: 'https://contoh.test/a.pdf' });
    const catalog = new SupabaseBookCatalog(a.client);
    expect(await catalog.isAdmin()).toBe(false);
    expect((await catalog.list()).some((row) => row.title === `Katalog ${stamp}`)).toBe(true);
    await expect(
      catalog.create({
        title: `Nyusup ${stamp}`,
        author: null,
        format: 'pdf',
        external_url: 'https://contoh.test/x.pdf',
        cover_url: null,
      }),
    ).rejects.toBeInstanceOf(CatalogError);
  });

  it('admin (diisi lewat SQL) bisa menambah, mengubah, dan menghapus katalog', async () => {
    const { error } = await admin.from('app_admins').insert({ user_id: b.id });
    if (error) throw error;
    const catalog = new SupabaseBookCatalog(b.client);
    expect(await catalog.isAdmin()).toBe(true);

    const row = await catalog.create({
      title: `Admin ${stamp}`,
      author: 'Penulis',
      format: 'pdf',
      external_url: 'https://contoh.test/b.pdf',
      cover_url: null,
    });
    const updated = await catalog.update(row.id, { ...row, title: `Admin ubah ${stamp}` });
    expect(updated.title).toBe(`Admin ubah ${stamp}`);

    await catalog.remove(row.id);
    expect((await new SupabaseBookCatalog(a.client).list()).some((r) => r.id === row.id)).toBe(
      false,
    );
  });
});
