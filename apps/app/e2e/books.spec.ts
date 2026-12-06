import { expect, test, type Page } from '@playwright/test';
import { confirmationLink, newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas Fase 2 (rencana Task 16, disesuaikan About #62/#64/#66):
 * admin mengunggah PDF ke katalog dengan password → pembaca baru mendaftar, langsung melihat buku
 * katalog di pustaka, mengunduhnya, membaca sampai halaman 5 → buka lagi di halaman 5 → progres
 * tersimpan di server.
 */
const BOOK_TITLE = 'Buku Uji E2E';

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} tidak diisi global-setup`);
  return value;
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi').fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/auth\//);
}

/** Akun baru selalu lewat onboarding 4 langkah; nilai bawaan cukup untuk tes buku. */
async function finishOnboarding(page: Page) {
  await expect(page).toHaveURL(/\/onboarding/);
  for (const step of ['timezone', 'schedule', 'target']) {
    await expect(page).toHaveURL(new RegExp(`/onboarding/${step}`));
    await page.getByRole('button', { name: 'Lanjut' }).click();
  }
  await page.getByRole('button', { name: 'Mulai pakai Lazy Breaker' }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function openCatalogSheet(page: Page) {
  await page.goto('/books');
  await page.getByRole('button', { name: 'Kelola katalog' }).click();
  return page.getByRole('dialog');
}

/** Toolbar reader bersembunyi saat diam; gerakan mouse memunculkannya lagi. */
async function pageInput(page: Page) {
  await page.mouse.move(400, 300);
  await page.mouse.move(420, 320);
  return page.getByLabel('Ke halaman');
}

async function signOut(page: Page) {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page).toHaveURL(/\/onboarding|\/auth\//);
}

test.describe.serial('Buku: katalog admin → pembaca', () => {
  test('admin mengunggah PDF ke katalog setelah memasukkan password', async ({ page }) => {
    const email = env('E2E_ADMIN_EMAIL');
    const password = env('E2E_ADMIN_PASSWORD');
    await signIn(page, email, password);
    await finishOnboarding(page);

    const sheet = await openCatalogSheet(page);
    await sheet.getByLabel('Unggah buku ke katalog').setInputFiles(env('E2E_PDF'));

    // Password salah ditolak, katalog belum berubah.
    const confirm = sheet.getByRole('form', { name: 'Masukkan password admin' });
    await confirm.getByLabel('Password').fill('bukan-password-ini');
    await confirm.getByRole('button', { name: 'Lanjutkan' }).click();
    await expect(confirm.getByText('Password salah.')).toBeVisible();

    await confirm.getByLabel('Password').fill(password);
    await confirm.getByRole('button', { name: 'Lanjutkan' }).click();
    await expect(sheet.getByRole('status')).toContainText(BOOK_TITLE);
    await expect(sheet.getByRole('button', { name: `Hapus “${BOOK_TITLE}”` })).toBeVisible();

    await signOut(page);
  });

  test('pembaca langsung melihat katalog, mengunduh, membaca, dan progresnya tersimpan', async ({
    page,
  }) => {
    const email = newEmail('reader');
    const password = newPassword();

    // Daftar lewat aplikasi, konfirmasi lewat tautan di email (Mailpit lokal).
    await page.goto('/auth/sign-up');
    await page.getByLabel('Nama panggilan').fill('Pembaca E2E');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Kata sandi').fill(password);
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await expect(page.getByText('Cek email kamu')).toBeVisible();
    const verify = await fetch(await confirmationLink(email), { redirect: 'manual' });
    expect(verify.status).toBeLessThan(400);

    await signIn(page, email, password);
    await finishOnboarding(page);

    // Pustaka = katalog (About #66): buku admin langsung tampil, tanpa tombol tambah/kelola.
    await page.goto('/books');
    const card = page.getByRole('link', { name: new RegExp(BOOK_TITLE) });
    await expect(card).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kelola katalog' })).toHaveCount(0);
    await card.click();

    // Detail buku: unduh file utuh ke perangkat untuk dibaca offline.
    await expect(page).toHaveURL(/\/books\/[^/]+$/);
    const detailUrl = page.url();
    await expect(page.getByRole('button', { name: 'Hapus buku' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Unduh ke perangkat' }).click();
    await expect(page.getByText(/Tersedia offline/)).toBeVisible();

    // Reader → halaman 5.
    await page.getByRole('link', { name: 'Baca', exact: true }).click();
    await expect(page.getByText('/ 8')).toBeVisible();
    const input = await pageInput(page);
    await input.fill('5');
    await input.press('Enter');
    await expect(await pageInput(page)).toHaveAttribute('placeholder', '5');

    // Tutup lalu buka lagi: kembali ke halaman 5.
    await pageInput(page);
    await page.getByRole('link', { name: 'Kembali', exact: true }).click();
    await expect(page).toHaveURL(/\/books$/);
    await page.goto(detailUrl);
    // Setelah ada progres, tombolnya menjadi "Lanjutkan membaca" (5 dari 8 halaman).
    await expect(page.getByRole('progressbar', { name: '63% dibaca' })).toBeVisible();
    await page.getByRole('link', { name: 'Lanjutkan membaca' }).click();
    await expect(page.getByText('/ 8')).toBeVisible();
    await expect(await pageInput(page)).toHaveAttribute('placeholder', '5');

    // Progres sampai ke server (sync berjalan di latar, jadi ditunggu).
    const service = serviceClient();
    const { data: users } = await service.auth.admin.listUsers({ perPage: 1000 });
    const readerId = users.users.find((u) => u.email === email)?.id;
    expect(readerId).toBeDefined();
    await expect
      .poll(
        async () => {
          const { data } = await service
            .from('reading_progress')
            .select('location')
            .eq('user_id', readerId ?? '');
          return data?.[0]?.location ?? null;
        },
        { timeout: 60_000, intervals: [1_000, 2_000, 5_000] },
      )
      .toBe('page:5');
  });
});
