import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CatalogError, RLS_DENIED, SupabaseBookCatalog } from '../../src/remote/book-catalog';
import {
  catalogCoverPath,
  catalogFilePath,
  SupabaseBookStorage,
} from '../../src/remote/book-storage';
import type { Database } from '../../src/database.types';
import { createSupabaseClient, type LbSupabaseClient } from '../../src/remote/supabase-client';
import { readLocalSupabase } from './local-supabase';

/**
 * Katalog buku (About #62, #64) terhadap Supabase LOKAL: file & sampul di folder `catalog/`,
 * ditulis hanya admin yang baru memasukkan password, dibaca semua pengguna login.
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

run('katalog buku admin di Supabase lokal', () => {
  const cfg = local ?? { url: '', anonKey: '', serviceKey: '' };
  const stamp = String(Date.now());
  const PASSWORD = 'rahasia-uji-123';
  let service: ReturnType<typeof createClient<Database>>;
  const users: string[] = [];
  const files: string[] = [];
  const covers: string[] = [];

  const newClient = () =>
    createSupabaseClient({ url: cfg.url, anonKey: cfg.anonKey, storage: memoryStorage() });

  async function createUser(name: string): Promise<{ id: string; email: string }> {
    const email = `${name}-${stamp}@test.local`;
    const { data, error } = await service.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
    users.push(data.user.id);
    return { id: data.user.id, email };
  }

  /** Masuk dengan password: klaim `amr` berisi waktu password dimasukkan (konfirmasi admin). */
  async function withPassword(email: string): Promise<LbSupabaseClient> {
    const client = newClient();
    const login = await client.auth.signInWithPassword({ email, password: PASSWORD });
    if (login.error) throw login.error;
    return client;
  }

  /** Masuk lewat tautan email: sesi sah, tetapi tanpa konfirmasi password. */
  async function withMagicLink(email: string): Promise<LbSupabaseClient> {
    const link = await service.auth.admin.generateLink({ type: 'magiclink', email });
    if (link.error) throw link.error;
    const client = newClient();
    const verify = await client.auth.verifyOtp({
      token_hash: link.data.properties.hashed_token,
      type: 'magiclink',
    });
    if (verify.error) throw verify.error;
    return client;
  }

  let reader: LbSupabaseClient;
  let adminEmail: string;
  let catalogId: string;

  beforeAll(async () => {
    service = createClient<Database>(cfg.url, cfg.serviceKey, {
      auth: { persistSession: false },
    });
    const user = await createUser('pembaca');
    reader = await withPassword(user.email);
    const admin = await createUser('admin');
    adminEmail = admin.email;
    const { error } = await service.from('app_admins').insert({ user_id: admin.id });
    if (error) throw error;
  });

  afterAll(async () => {
    if (files.length > 0) await service.storage.from('book-files').remove(files);
    if (covers.length > 0) await service.storage.from('book-covers').remove(covers);
    await service.from('book_catalog').delete().like('title', `%${stamp}%`);
    for (const id of users) await service.auth.admin.deleteUser(id);
  });

  it('admin yang baru memasukkan password bisa mengunggah buku ke katalog', async () => {
    const client = await withPassword(adminEmail);
    const storage = new SupabaseBookStorage(client);
    const catalog = new SupabaseBookCatalog(client);
    expect(await catalog.isAdmin()).toBe(true);

    catalogId = crypto.randomUUID();
    const filePath = catalogFilePath(catalogId, 'pdf');
    const coverPath = catalogCoverPath(catalogId);
    files.push(filePath);
    covers.push(coverPath);
    await storage.uploadBook(filePath, new Blob(['%PDF-1.4 isi katalog']), 'pdf');
    await storage.uploadCover(coverPath, new Blob(['jpeg'], { type: 'image/jpeg' }));
    const row = await catalog.create({
      id: catalogId,
      title: `Katalog ${stamp}`,
      author: 'Penulis',
      language: 'id',
      format: 'pdf',
      file_path: filePath,
      cover_path: coverPath,
      file_size_bytes: 20,
      total_pages: 1,
    });
    expect(row.file_path).toBe(filePath);

    const updated = await catalog.update(catalogId, {
      title: `Katalog ubah ${stamp}`,
      author: null,
    });
    expect(updated.title).toBe(`Katalog ubah ${stamp}`);
  });

  it('pengguna biasa bisa membaca katalog, mengunduh file, dan melihat sampulnya', async () => {
    const catalog = new SupabaseBookCatalog(reader);
    expect(await catalog.isAdmin()).toBe(false);
    expect((await catalog.list()).some((row) => row.id === catalogId)).toBe(true);
    const storage = new SupabaseBookStorage(reader);
    const blob = await storage.downloadBook(catalogFilePath(catalogId, 'pdf'));
    expect(await blob.text()).toBe('%PDF-1.4 isi katalog');
    expect(await storage.coverUrl(catalogCoverPath(catalogId))).toMatch(/^http/);
  });

  it('pengguna biasa tidak bisa mengunggah ke katalog maupun ke folder sendiri', async () => {
    const storage = new SupabaseBookStorage(reader);
    await expect(
      storage.uploadBook(catalogFilePath(crypto.randomUUID(), 'pdf'), new Blob(['%PDF']), 'pdf'),
    ).rejects.toMatchObject({ code: 'forbidden' });
    const { data } = await reader.auth.getUser();
    await expect(
      storage.uploadBook(`${data.user?.id ?? ''}/pribadi.pdf`, new Blob(['%PDF']), 'pdf'),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('admin tanpa konfirmasi password ditolak server', async () => {
    const client = await withMagicLink(adminEmail);
    const catalog = new SupabaseBookCatalog(client);
    expect(await catalog.isAdmin()).toBe(true);
    await expect(
      new SupabaseBookStorage(client).uploadBook(
        catalogFilePath(crypto.randomUUID(), 'pdf'),
        new Blob(['%PDF']),
        'pdf',
      ),
    ).rejects.toMatchObject({ code: 'forbidden' });
    await expect(catalog.remove(catalogId)).rejects.toMatchObject({ code: RLS_DENIED });
    await expect(
      catalog.update(catalogId, { title: `Nyusup ${stamp}`, author: null }),
    ).rejects.toBeInstanceOf(CatalogError);
  });

  it('admin menghapus buku: hilang dari katalog pengguna, file tetap ada', async () => {
    await new SupabaseBookCatalog(await withPassword(adminEmail)).remove(catalogId);
    expect((await new SupabaseBookCatalog(reader).list()).some((r) => r.id === catalogId)).toBe(
      false,
    );
    const blob = await new SupabaseBookStorage(reader).downloadBook(
      catalogFilePath(catalogId, 'pdf'),
    );
    expect(blob.size).toBeGreaterThan(0);
  });
});
