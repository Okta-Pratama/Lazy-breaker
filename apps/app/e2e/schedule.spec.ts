import { expect, test } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas Fase 3: buat jadwal Rutin → muncul di Hari Ini & Agenda → jadwal kedua di jam yang
 * sama terdeteksi bentrok berat (butuh konfirmasi) → check-in dari linimasa → tersimpan di server.
 *
 * Jam peramban dipasang ke "kemarin 10:00 WIB" (tetap berjalan): jadwal bawaan wizard 08:00–09:00
 * sudah lewat sehingga tombol check-in muncul, dan hasilnya tidak bergantung jam tes dijalankan.
 * Waktu di masa lalu aman untuk sesi Supabase (token dianggap belum kedaluwarsa).
 */
function yesterdayAtTenWib(): { at: Date; day: string } {
  const todayWib = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  const at = new Date(`${todayWib}T10:00:00+07:00`);
  at.setUTCDate(at.getUTCDate() - 1);
  return { at, day: new Date(at.getTime() + 7 * 3_600_000).toISOString().slice(0, 10) };
}

test('Jadwal: buat, bentrok, Hari Ini, Agenda, check-in tersimpan di server', async ({ page }) => {
  const service = serviceClient();
  const email = newEmail('schedule');
  const password = newPassword();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const userId = created.data.user.id;

  const { at, day } = yesterdayAtTenWib();
  // Kejadian sebelum akun ada tidak bisa di-check-in, jadi akun tes dibuat seolah sudah lama.
  const backdated = await service
    .from('profiles')
    .update({ created_at: new Date(at.getTime() - 7 * 86_400_000).toISOString() })
    .eq('id', userId);
  if (backdated.error) throw backdated.error;
  await page.clock.setSystemTime(at);
  await signIn(page, email, password);
  await finishOnboarding(page);

  // 1. Jadwal Rutin pertama (kategori bawaan Kuliah = Wajib, 08:00, 60 menit, hari ini).
  await page.goto('/schedule/new');
  await page.getByRole('button', { name: /^Rutin/ }).click();
  await page.getByLabel('Nama jadwal').fill('Kuliah E2E');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page).toHaveURL(/\/schedule\/[0-9a-f-]{36}/);

  // 2. Jadwal kedua di jam yang sama: bentrok berat, Simpan baru aktif setelah konfirmasi.
  await page.goto('/schedule/new?kind=routine');
  await page.getByLabel('Nama jadwal').fill('Praktikum E2E');
  await expect(page.getByText('Bentrok berat').first()).toBeVisible();
  const save = page.getByRole('button', { name: 'Simpan' });
  await expect(save).toBeDisabled();
  await page.getByRole('checkbox', { name: /tetap ingin menyimpan/ }).check();
  await save.click();
  await expect(page).toHaveURL(/\/schedule\/[0-9a-f-]{36}/);

  // 3. Hari Ini: kedua jadwal di linimasa, check-in Selesai.
  await page.goto('/');
  await page.getByRole('button', { name: /sudah lewat/ }).click();
  await expect(page.getByText('Kuliah E2E').first()).toBeVisible();
  await expect(page.getByText('Praktikum E2E').first()).toBeVisible();
  await page.getByRole('button', { name: 'Tandai Kuliah E2E selesai' }).click();
  await expect(page.getByRole('button', { name: 'Batalkan check-in' }).first()).toBeVisible();

  // 4. Agenda + daftar bentrok per pasangan.
  await page.goto('/schedule?view=agenda');
  await expect(page.getByText('Kuliah E2E').first()).toBeVisible();
  const conflicts = page.locator('section[aria-labelledby="conflicts-title"]');
  await expect(conflicts).toContainText(
    /Kuliah E2E bentrok dengan Praktikum E2E|Praktikum E2E bentrok dengan Kuliah E2E/,
  );

  // 5. Sync sampai ke server: dua event dan satu check-in "done" untuk hari itu.
  await expect
    .poll(
      async () => {
        const events = await service
          .from('events')
          .select('title, priority')
          .eq('user_id', userId)
          .is('deleted_at', null);
        const checkins = await service
          .from('checkins')
          .select('status, occurrence_date')
          .eq('user_id', userId)
          .is('deleted_at', null);
        return {
          events: (events.data ?? []).map((e) => e.title).sort(),
          checkins: checkins.data ?? [],
        };
      },
      { timeout: 30_000 },
    )
    .toEqual({
      // Jadwal tidur dibuat otomatis dari onboarding (About #154).
      events: ['Kuliah E2E', 'Praktikum E2E', 'Tidur'],
      checkins: [{ status: 'done', occurrence_date: day }],
    });

  // 6. Cari → hapus → Urungkan: jadwalnya kembali, juga di server.
  await page.goto('/search?q=praktikum');
  await page.getByRole('link', { name: 'Praktikum E2E' }).click();
  await page.getByRole('button', { name: 'Hapus' }).click();
  await page
    .getByRole('dialog')
    .or(page.getByRole('alertdialog'))
    .getByRole('button')
    .first()
    .waitFor();
  await page.getByRole('button', { name: /Semua/ }).click();
  await page.getByRole('button', { name: 'Urungkan' }).click();
  // Lewat menu, bukan goto(): muat ulang penuh di milidetik yang sama memutus tulisan IndexedDB.
  await page.getByRole('button', { name: 'Cari', exact: true }).click();
  await page.getByRole('searchbox').fill('praktikum');
  await expect(page.getByRole('link', { name: 'Praktikum E2E' })).toBeVisible();
  await expect
    .poll(async () => {
      const { data } = await service
        .from('events')
        .select('deleted_at')
        .eq('user_id', userId)
        .eq('title', 'Praktikum E2E');
      return data;
    })
    .toEqual([{ deleted_at: null }]);
});
