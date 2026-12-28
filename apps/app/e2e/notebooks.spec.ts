import { expect, test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@lazy-breaker/db';
import { finishOnboarding, signIn } from './support/app';
import { localSupabase } from './support/local-supabase';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas buku sendiri: tulis → lanjut sendiri ke halaman dua → perangkat lain menulis di halaman
 * yang sama selagi offline → keduanya tetap ada → Cari membuka halamannya.
 */
test('Buku sendiri: tulis, lanjut ke halaman kedua, gabung dengan perangkat lain, lalu Cari', async ({
  page,
}) => {
  const email = newEmail('buku');
  const password = newPassword();
  const created = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;
  const local = localSupabase();
  const other = createClient<Database>(local.url, local.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const login = await other.auth.signInWithPassword({ email, password });
  if (login.error) throw login.error;

  await signIn(page, email, password);
  await finishOnboarding(page);
  await page.goto('/focus?view=books');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Buku/ }).click();
  await page.getByLabel('Judul').fill('Basis Data');
  await page.getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page).toHaveURL(/\/notebooks\/[0-9a-f-]{36}$/);
  const bookId = page.url().split('/').pop() ?? '';

  // 1. Tiga puluh tujuh baris tidak muat di satu halaman: sisanya pindah, kursornya ikut.
  const sheets = page.locator('.nb-page');
  await sheets.first().getByText('Tulis di sini').click({ force: true });
  await page.keyboard.type('Baris 1');
  for (let i = 2; i <= 37; i++) {
    await page.keyboard.press('Enter');
    await page.keyboard.type(`Baris ${String(i)}`);
  }
  await expect(sheets).toHaveCount(2);
  await expect(sheets.first()).not.toContainText('Baris 37');
  await expect(sheets.nth(1)).toContainText('Baris 36');
  await expect(sheets.nth(1)).toContainText('Baris 37');

  const serverPages = async () => {
    const { data, error } = await other
      .from('notebook_pages')
      .select('id, content, plain_text')
      .eq('notebook_id', bookId)
      .order('position');
    if (error) throw error;
    return data;
  };
  await expect
    .poll(async () => (await serverPages())[1]?.plain_text ?? '', { timeout: 45_000 })
    .toContain('Baris 37');

  // 2. Perangkat lain menambah kotak di halaman kedua selagi peramban ini offline dan mengetik.
  await page.context().setOffline(true);
  await page.keyboard.type(' ditulis offline');
  const [, second] = await serverPages();
  if (!second) throw new Error('halaman kedua belum ada di server');
  const content = second.content as { boxes: Record<string, object> };
  const sent = await other
    .from('notebook_pages')
    .update({
      content: {
        boxes: {
          ...content.boxes,
          lain: {
            id: 'lain',
            v: { lain: 1 },
            kind: 'text',
            x: 250,
            y: 400,
            w: 180,
            text: 'Dari perangkat lain',
            doc: {
              type: 'doc',
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Dari perangkat lain' }] },
              ],
            },
          },
        },
      },
    })
    .eq('id', second.id);
  if (sent.error) throw sent.error;
  await page.context().setOffline(false);
  await expect(sheets.nth(1)).toContainText('Dari perangkat lain', { timeout: 60_000 });
  await expect(sheets.nth(1)).toContainText('Baris 37 ditulis offline');
  await expect
    .poll(async () => JSON.stringify((await serverPages())[1]?.content), { timeout: 60_000 })
    .toMatch(/Dari perangkat lain.*ditulis offline|ditulis offline.*Dari perangkat lain/);

  // 3. Cari langsung ke halaman yang memuat katanya.
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('ditulis offline');
  await page.getByRole('link', { name: /Basis Data/ }).click();
  await expect(page).toHaveURL(new RegExp(`/notebooks/${bookId}\\?page=${second.id}`));
  await expect(sheets.nth(1)).toContainText('Baris 37 ditulis offline');
});
