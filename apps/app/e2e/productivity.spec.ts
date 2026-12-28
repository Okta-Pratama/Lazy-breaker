import { expect, test } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/**
 * Alur emas Fase 4: buat kartu di Papan Utama → ▶ mulai sesi dari kartu → 30 menit kemudian
 * selesaikan dengan nilai fokus → Perkembangan & skor berubah → sesi tersimpan di server, di
 * Ruang Pribadi, tertaut ke kartunya.
 *
 * Jam peramban dipasang ke "kemarin 10:00 WIB" (tetap berjalan) lalu dimajukan 30 menit, supaya
 * angka tidak bergantung jam tes dijalankan dan tidak perlu menunggu sungguhan.
 */
function yesterdayAtTenWib(): Date {
  const todayWib = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  const at = new Date(`${todayWib}T10:00:00+07:00`);
  at.setUTCDate(at.getUTCDate() - 1);
  return at;
}

test('Produktif: kartu → timer → selesai → Perkembangan & skor → tersimpan di server', async ({
  page,
}) => {
  const service = serviceClient();
  const email = newEmail('focus');
  const password = newPassword();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const userId = created.data.user.id;

  const start = yesterdayAtTenWib();
  await page.clock.setSystemTime(start);
  await signIn(page, email, password);
  await finishOnboarding(page);

  // 1. Papan Utama (dibuat saat pendaftaran) → kartu baru di kolom pertama.
  await page.goto('/focus?view=boards');
  await page.getByText('Papan', { exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Pilih papan, sekarang Papan Utama' }),
  ).toBeVisible();
  const todo = page.getByRole('region', { name: 'Akan Dikerjakan' });
  await todo.getByLabel('Tugas baru di Akan Dikerjakan').fill('Tugas E2E');
  await todo.getByLabel('Tugas baru di Akan Dikerjakan').press('Enter');
  await expect(todo.getByRole('button', { name: 'Buka tugas Tugas E2E' })).toBeVisible();

  // 2. ▶ dari kartu tanpa jenis → pilih Ngoding → panel timer muncul di atas papannya, dan kartunya
  //    pindah ke Sedang Dikerjakan.
  await todo.getByRole('button', { name: 'Mulai fokus: Tugas E2E' }).click();
  await page.getByText('Ngoding', { exact: true }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const bar = page.getByRole('region', { name: 'Sedang dikerjakan Tugas E2E' });
  await expect(bar).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Sedang Dikerjakan', exact: true })
      .getByRole('button', { name: 'Buka tugas Tugas E2E' }),
  ).toBeVisible();

  // 3. 30 menit setelah sesi dimulai (bukan setelah `start`: login & onboarding makan waktu):
  //    selesaikan dengan rating 5. Waktu selesai dibekukan saat dialog dibuka.
  const startedAt = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(new Date(startedAt + 30 * 60_000 + 1_000));
  // 30 menit tanpa input melewati batas idle (5 menit): input pertama memunculkan dialog idle
  // (11 §5.3). Dalam skenario ini pengguna memang bekerja (mis. membaca), jadi waktunya dihitung.
  await page.mouse.move(10, 10);
  await page
    .getByRole('alertdialog', { name: 'Tadi sempat berhenti?' })
    .getByRole('button', { name: 'Tetap hitung' })
    .click();
  await bar.getByRole('button', { name: 'Selesai' }).click();
  // `\s`: angka dan satuannya disambung spasi yang tidak bisa pecah.
  await expect(page.getByText(/Dikerjakan selama 30\smnt/)).toBeVisible();
  await page.getByText('5', { exact: true }).click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  // Lembarnya dulu: selama terbuka, bilah di belakangnya sudah terhitung tersembunyi, jadi menunggu
  // bilahnya saja tidak menunggu sesinya tersimpan.
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(bar).toBeHidden();

  // 4. Perkembangan: 30 dari 180 menit berbobot; hanya waktu fokus yang berlaku
  //    (akun baru tanpa lokasi & jadwal wajib) → skor 30/180 = 17.
  await page.goto('/focus/stats');
  await expect(page.getByRole('region', { name: /^Waktu fokus 30\smnt$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tiap hari' })).toContainText(
    /Hari ini, 30\smnt dari target 3\sjam/,
  );
  const score = page.getByRole('region', { name: 'Skor hari ini' });
  await expect(score.getByText('17', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Jam berapa kamu paling fokus' })).toContainText(
    '5 dari 5',
  );

  // 5. Hari Ini menampilkan skor yang sama.
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Sejauh ini' })).toContainText(
    'Skor hari ini 17 dari 100',
  );

  // 6. Server: satu sesi selesai, tertaut ke kartu, di Ruang Pribadi.
  await expect
    .poll(
      async () => {
        const { data } = await service
          .from('activity_sessions')
          .select('card_id, space_id, source, ended_at, active_seconds, focus_rating, cards(title)')
          .eq('user_id', userId)
          .is('deleted_at', null);
        const personal = await service
          .from('spaces')
          .select('id')
          .eq('user_id', userId)
          .eq('kind', 'personal')
          .single();
        return (data ?? []).map((s) => ({
          card: s.cards?.title ?? null,
          personal: s.space_id === personal.data?.id,
          source: s.source,
          ended: s.ended_at !== null,
          minutes: Math.floor((s.active_seconds ?? 0) / 60),
          rating: s.focus_rating,
        }));
      },
      { timeout: 45_000 },
    )
    .toEqual([
      { card: 'Tugas E2E', personal: true, source: 'timer', ended: true, minutes: 30, rating: 5 },
    ]);
});
