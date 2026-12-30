import { expect, test } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

const RAIL = 72;
const OPEN = 236;

/** Sidebar melebar hanya selama ditunjuk (About #164). Murni CSS, jadi hanya bisa diuji di browser. */
test('sidebar melebar saat ditunjuk dan mengecil lagi, juga sesudah menu diklik', async ({
  page,
}) => {
  const email = newEmail('sidebar');
  const password = newPassword();
  const created = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;
  await signIn(page, email, password);
  await finishOnboarding(page);

  const sidebar = page.getByRole('complementary').first();
  const width = async () => Math.round((await sidebar.boundingBox())?.width ?? 0);
  const contentLeft = async () =>
    Math.round((await page.getByRole('heading', { level: 1 }).boundingBox())?.x ?? 0);

  // Kapsul penanda menempati menu yang aktif, juga selagi sidebar berubah lebar.
  const offMark = () =>
    sidebar.evaluate((el) => {
      const mark = el.querySelector('[data-glide-shown] > span')?.getBoundingClientRect();
      const active = el.querySelector('[aria-current="page"]')?.getBoundingClientRect();
      if (!mark || !active) return null;
      return Math.max(
        Math.abs(mark.x - active.x),
        Math.abs(mark.y - active.y),
        Math.abs(mark.width - active.width),
      );
    });

  await page.mouse.move(900, 400);
  await expect.poll(width).toBe(RAIL);
  await expect.poll(offMark).toBeLessThan(1);
  const before = await contentLeft();

  await page.mouse.move(RAIL / 2, 300);
  await expect.poll(width).toBe(OPEN);
  // Melayang di atas halaman: isinya tidak ikut bergeser.
  expect(await contentLeft()).toBe(before);
  await expect.poll(offMark).toBeLessThan(1);

  // Bagian Produktif baru terbuka saat ditunjuk, dan tetap terbuka saat kursor turun ke menu di
  // bawahnya: menu yang mau diklik tidak boleh melompat (About #258).
  const tasks = sidebar.getByRole('link', { name: 'Tugas', exact: true });
  const finance = sidebar.getByRole('link', { name: 'Keuangan' });
  await sidebar.getByRole('button', { name: 'Cari' }).hover();
  await expect(tasks).toBeHidden();
  await sidebar.getByRole('link', { name: 'Produktif' }).hover();
  await expect(tasks).toBeVisible();
  await page.waitForTimeout(300);
  const y = (await finance.boundingBox())?.y;
  await finance.hover();
  await page.waitForTimeout(300);
  expect((await finance.boundingBox())?.y).toBe(y);
  await sidebar.getByRole('link', { name: 'Produktif' }).hover();
  await tasks.click();
  await expect(page).toHaveURL(/\/focus\?view=boards$/);
  await expect(tasks).toHaveAttribute('aria-current', 'page');
  await page.mouse.move(900, 400);
  await expect.poll(width).toBe(RAIL);
  await expect(tasks).toBeHidden();
  await page.mouse.move(RAIL / 2, 300);
  await expect.poll(width).toBe(OPEN);

  // Menu yang diklik tetap memegang fokus; itu tidak boleh menahan sidebar terbuka.
  await sidebar.getByRole('link', { name: 'Keuangan' }).click();
  await expect(page).toHaveURL(/\/finance$/);
  await expect.poll(offMark).toBeLessThan(1);
  await page.mouse.move(900, 400);
  await expect.poll(width).toBe(RAIL);

  // Dengan keyboard: perhentian pertama melompati menu, yang kedua melebarkannya supaya terbaca.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Lewati ke isi' })).toBeFocused();
  await expect.poll(width).toBe(RAIL);
  await page.keyboard.press('Tab');
  await expect.poll(width).toBe(OPEN);
});
