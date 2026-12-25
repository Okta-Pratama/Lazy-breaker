import { expect, test, type Page } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas Fase 5B (11-fitur-tim §9): A membuat ruang tim + board + kartu → A membuat tautan
 * undangan → B membuka tautan, menyetujui, bergabung → B memindah kartu → A melihat kartu itu
 * di kolom baru. Dua konteks peramban = dua perangkat berbeda.
 */
async function newUser(role: string) {
  const email = newEmail(role);
  const password = newPassword();
  const created = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;
  return { email, password, id: created.data.user.id };
}

async function openTeamBoard(page: Page, team: string, board: string) {
  await page.goto('/focus?view=boards');
  await page.getByRole('button', { name: /^Ruang aktif:/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: new RegExp(team) })
    .click();
  await page.getByRole('link', { name: new RegExp(board) }).click();
}

test('Ruang tim: undang → setuju & bergabung → anggota memindah kartu → pemilik melihatnya', async ({
  browser,
}) => {
  const a = await newUser('owner');
  const b = await newUser('member');
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  // 1. A membuat ruang tim. Undangan baru bisa dibuat setelah ruang tersimpan di server, yaitu
  //    saat baris pemilik (dibuat trigger server) tiba lewat sync dan "Kamu" tampil di Anggota.
  await signIn(pageA, a.email, a.password);
  await finishOnboarding(pageA);
  await pageA.goto('/spaces');
  await pageA.getByRole('button', { name: 'Buat ruang tim' }).click();
  await pageA.getByLabel('Nama ruang').fill('Tim E2E');
  await pageA.getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(pageA.getByRole('button', { name: 'Ruang aktif: Tim E2E' })).toBeVisible();
  const members = pageA.getByRole('region', { name: 'Anggota' });
  await expect(members.getByText('Kamu')).toBeVisible();

  // 2. A membuat tautan undangan (Editor).
  await pageA.getByRole('button', { name: 'Undang', exact: true }).click();
  const invite = pageA.getByRole('region', { name: 'Undang anggota' });
  await invite.getByRole('button', { name: 'Buat undangan' }).click();
  const link = await invite.getByLabel('Tautan undangan').inputValue();
  expect(link).toMatch(/\/invite\/[0-9a-f]{48}$/);

  // 3. A membuat board di ruang tim + satu kartu.
  await pageA.goto('/focus?view=boards');
  await pageA.getByRole('button', { name: 'Papan baru' }).click();
  await pageA.getByLabel('Nama papan').fill('Papan Tim');
  await pageA.getByRole('button', { name: 'Buat', exact: true }).click();
  const todoA = pageA.getByRole('region', { name: 'Akan Dikerjakan' });
  await todoA.getByLabel('Tugas baru di Akan Dikerjakan').fill('Bab 2');
  await todoA.getByLabel('Tugas baru di Akan Dikerjakan').press('Enter');
  await expect(todoA.getByRole('button', { name: 'Buka tugas Bab 2' })).toBeVisible();
  // Pastikan board & kartu sudah terkirim sebelum B bergabung.
  const service = serviceClient();
  await expect
    .poll(
      async () => (await service.from('cards').select('id').eq('title', 'Bab 2')).data?.length,
      {
        // Sync berkala tiap 30 detik.
        timeout: 45_000,
      },
    )
    .toBe(1);

  // 4. B membuka tautan, menyetujui, lalu bergabung.
  await signIn(pageB, b.email, b.password);
  await finishOnboarding(pageB);
  await pageB.goto(new URL(link).pathname);
  await expect(pageB.getByText(/mengundangmu ke Tim E2E sebagai Editor/)).toBeVisible();
  const join = pageB.getByRole('button', { name: 'Bergabung' });
  await expect(join).toBeDisabled();
  await pageB.getByLabel('Saya mengerti dan setuju').check();
  await join.click();
  await expect(pageB.getByRole('button', { name: 'Ruang aktif: Tim E2E' })).toBeVisible();
  await expect(pageB.getByRole('region', { name: 'Anggota' })).toBeVisible();

  // 5. B memindah kartu ke "Sedang Dikerjakan" lewat detail kartu.
  await openTeamBoard(pageB, 'Tim E2E', 'Papan Tim');
  await pageB.getByRole('button', { name: 'Buka tugas Bab 2' }).click();
  await pageB
    .getByRole('combobox', { name: 'Kolom', exact: true })
    .selectOption({ label: 'Sedang Dikerjakan' });
  await pageB.getByRole('button', { name: 'Simpan' }).click();
  await expect
    .poll(
      async () => {
        const card = await service.from('cards').select('column_id').eq('title', 'Bab 2').single();
        if (!card.data) return null;
        const column = await service
          .from('board_columns')
          .select('title')
          .eq('id', card.data.column_id)
          .single();
        return column.data?.title ?? null;
      },
      { timeout: 45_000 },
    )
    .toBe('Sedang Dikerjakan');

  // 6. A memuat ulang (sync saat dibuka) dan melihat kartu di kolom baru, serta riwayatnya.
  await expect(async () => {
    await pageA.reload();
    const doing = pageA.getByRole('region', { name: 'Sedang Dikerjakan' });
    await expect(doing.getByRole('button', { name: 'Buka tugas Bab 2' })).toBeVisible({
      timeout: 5_000,
    });
  }).toPass({ timeout: 30_000 });

  await ctxA.close();
  await ctxB.close();
});
