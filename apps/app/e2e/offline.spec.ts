import { expect, test } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/** Web dipasang sekali saat online, ditutup, lalu dibuka lagi tanpa internet (blueprint 10 §5). */
test('Offline: tab baru terbuka tanpa internet, perubahan terkirim saat online', async ({
  page,
  context,
}) => {
  const service = serviceClient();
  const email = newEmail('offline');
  const password = newPassword();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;

  await signIn(page, email, password);
  await finishOnboarding(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));

  // Data akun tidak boleh masuk cache service worker, hanya berkas aplikasi.
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys())
      for (const request of await (await caches.open(name)).keys()) urls.push(request.url);
    return urls;
  });
  expect(cached.length).toBeGreaterThan(20);
  expect(cached.filter((url) => new URL(url).origin !== new URL(page.url()).origin)).toEqual([]);

  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  const errors: string[] = [];
  offline.on('pageerror', (error) => errors.push(error.message));

  // Halaman yang belum pernah dibuka saat online.
  for (const [url, heading] of [
    ['/finance', 'Keuangan'],
    ['/books', 'Produktif'],
    ['/focus/stats', 'Perkembangan'],
    ['/settings/help', 'Bantuan'],
  ] as const) {
    await offline.goto(url);
    await expect(offline.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
  }

  await offline.goto('/schedule/new?kind=routine');
  await offline.getByLabel('Nama jadwal').fill('Jadwal Offline');
  await offline.getByRole('button', { name: 'Simpan' }).click();
  await expect(offline).toHaveURL(/\/schedule\/[0-9a-f-]{36}/);

  await context.setOffline(false);
  await expect
    .poll(async () => {
      const { data } = await service
        .from('events')
        .select('title')
        .eq('user_id', created.data.user.id)
        .eq('title', 'Jadwal Offline');
      return data?.length;
    })
    .toBe(1);
  expect(errors).toEqual([]);
});
