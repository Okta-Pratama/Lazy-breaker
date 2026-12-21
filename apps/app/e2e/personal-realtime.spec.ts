import { expect, test } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Realtime Ruang Pribadi (01 §4.5, About #153): jadwal yang ditulis "perangkat lain" (di sini
 * langsung lewat service client) muncul di aplikasi yang sedang terbuka dalam hitungan detik, tanpa
 * menunggu putaran sync 30 detik dan tanpa memuat ulang halaman.
 */
test('Ruang Pribadi: perubahan dari perangkat lain muncul < 5 detik', async ({ page }) => {
  const service = serviceClient();
  const email = newEmail('realtime');
  const password = newPassword();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const userId = created.data.user.id;

  // Tunggu langganan kanal `own:<user>` dikonfirmasi server; event sebelum itu tidak terkirim.
  let changes = 0;
  const subscribed = page
    .waitForEvent('websocket', {
      predicate: (ws) => ws.url().includes('/realtime/'),
    })
    .then((ws) => {
      ws.on('framereceived', (frame) => {
        const text = typeof frame.payload === 'string' ? frame.payload : frame.payload.toString();
        if (text.includes('"postgres_changes"') && text.includes(`realtime:own:${userId}`)) {
          changes += 1;
        }
      });
      return ws;
    })
    .then((ws) =>
      ws.waitForEvent('framereceived', {
        predicate: (frame) => {
          const text = typeof frame.payload === 'string' ? frame.payload : frame.payload.toString();
          return text.includes(`realtime:own:${userId}`) && text.includes('"status":"ok"');
        },
        timeout: 30_000,
      }),
    );

  await signIn(page, email, password);
  await finishOnboarding(page);
  await page.goto('/schedule?view=agenda');
  await subscribed;

  const today = new Date().toISOString().slice(0, 10);
  const insert = await service.from('events').insert({
    user_id: userId,
    kind: 'routine',
    title: 'Rapat dari HP',
    category: 'kuliah',
    timezone: 'Asia/Jakarta',
    start_date: today,
    start_time: '23:00:00',
    duration_minutes: 30,
    rrule: 'FREQ=DAILY',
  });
  if (insert.error) throw insert.error;

  await expect(page.getByText('Rapat dari HP').first()).toBeVisible({ timeout: 5_000 });

  // Tidak ada loop: sync yang dipicu bel tidak boleh memicu bel baru terus-menerus (devices
  // sengaja tidak dipantau). Setelah tenang, jumlah bel tidak bertambah lagi.
  await page.waitForTimeout(3_000);
  const settled = changes;
  // Penghitung benar-benar melihat bel (setidaknya dari baris yang baru ditulis).
  expect(settled).toBeGreaterThan(0);
  await page.waitForTimeout(6_000);
  expect(changes).toBe(settled);
});
