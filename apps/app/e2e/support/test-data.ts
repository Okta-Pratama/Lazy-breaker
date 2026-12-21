import { randomBytes } from 'node:crypto';
import type { Database } from '@lazy-breaker/db';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { localSupabase } from './local-supabase';

/** Semua akun uji E2E memakai pola ini supaya pembersihan tidak menyentuh akun lain. */
export const E2E_EMAIL_SUFFIX = '@e2e.lazybreaker.test';

export function newEmail(role: string): string {
  return `e2e-${role}-${randomBytes(4).toString('hex')}${E2E_EMAIL_SUFFIX}`;
}

export function newPassword(): string {
  return `E2e-${randomBytes(9).toString('base64url')}`;
}

export function serviceClient(): SupabaseClient<Database> {
  const local = localSupabase();
  return createClient<Database>(local.url, local.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Tautan konfirmasi pendaftaran dari Mailpit (email lokal), ditunggu sampai datang. */
export async function confirmationLink(email: string, timeoutMs = 30_000): Promise<string> {
  const { mailpitUrl } = localSupabase();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const search = await fetch(
      `${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    );
    const found = (await search.json()) as { messages?: { ID: string }[] };
    const id = found.messages?.[0]?.ID;
    if (id) {
      const message = (await fetch(`${mailpitUrl}/api/v1/message/${id}`).then((r) => r.json())) as {
        Text?: string;
        HTML?: string;
      };
      const body = `${message.Text ?? ''} ${message.HTML ?? ''}`;
      const link = /https?:\/\/[^\s"'<>]+\/auth\/v1\/verify\?[^\s"'<>]+/.exec(body)?.[0];
      if (link) return link.replaceAll('&amp;', '&');
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Email konfirmasi untuk ${email} tidak datang.`);
}

/** Hapus akun uji beserta buku, katalog, dan file yang mereka buat. */
export async function cleanupE2eData(): Promise<void> {
  const service = serviceClient();
  const { data, error } = await service.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const users = data.users.filter((u) => u.email?.endsWith(E2E_EMAIL_SUFFIX));
  if (users.length === 0) return;
  const ids = users.map((u) => u.id);

  const check = (step: string, result: { error: { message: string } | null }) => {
    if (result.error) throw new Error(`Pembersihan E2E gagal (${step}): ${result.error.message}`);
  };

  check('books', await service.from('books').delete().in('user_id', ids));
  const catalog = await service
    .from('book_catalog')
    .select('id, file_path, cover_path')
    .in('created_by', ids);
  check('baca katalog', catalog);
  const rows = catalog.data ?? [];
  if (rows.length > 0) {
    check('file', await service.storage.from('book-files').remove(rows.map((r) => r.file_path)));
    const covers = rows.flatMap((r) => (r.cover_path ? [r.cover_path] : []));
    if (covers.length > 0) {
      check('sampul', await service.storage.from('book-covers').remove(covers));
    }
    const catalogIds = rows.map((r) => r.id);
    // Akun lain di DB lokal (mis. akun coba-coba pengembang yang sedang terbuka) bisa ikut
    // menyimpan katalog uji ke rak; barisnya menahan FK sehingga katalog tak bisa dihapus.
    check('buku akun lain', await service.from('books').delete().in('catalog_id', catalogIds));
    check('katalog', await service.from('book_catalog').delete().in('id', catalogIds));
  }
  // File whiteboard (.blb, gambar, thumbnail) di folder `{user}/{board}/`.
  for (const id of ids) {
    const boards = await service.storage.from('whiteboard-files').list(id);
    check('daftar whiteboard', boards);
    for (const board of boards.data ?? []) {
      const files = await service.storage.from('whiteboard-files').list(`${id}/${board.name}`);
      check('file whiteboard', files);
      const paths = (files.data ?? []).map((f) => `${id}/${board.name}/${f.name}`);
      if (paths.length > 0) {
        check('hapus whiteboard', await service.storage.from('whiteboard-files').remove(paths));
      }
    }
  }
  for (const id of ids) check('akun', await service.auth.admin.deleteUser(id));
}
