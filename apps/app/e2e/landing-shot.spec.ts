import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { finishOnboarding, signIn } from './support/app';
import { newEmail, newPassword, serviceClient } from './support/test-data';

/*
 * Bukan tes: membuat tangkapan layar aplikasi untuk landing page (About #277).
 * Jalankan `LANDING_SHOT=1 pnpm exec playwright test landing-shot` bila tampilan Hari Ini, Tugas, atau
 * Keuangan berubah.
 * Isinya akun contoh di Supabase lokal, dihapus lagi oleh global-teardown.
 */
test.skip(process.env.LANDING_SHOT !== '1', 'hanya dijalankan saat gambar landing dibuat ulang');

const TEXT = {
  id: {
    events: ['Olahraga pagi', 'Kuliah Basis Data', 'Rapat kelompok', 'Latihan futsal', 'Baca buku'],
    sleep: 'Tidur',
    lists: ['Akan Dikerjakan', 'Sedang Dikerjakan', 'Selesai'],
    tasks: [
      ['Revisi bab 2', 1, '21:00', null],
      ['Siapkan slide presentasi', 0, '18:00', null],
      ['Bayar uang kas', 0, '20:00', null],
      ['Kirim berkas', 2, null, '08:10'],
      ['Baca bab 3', 2, null, '09:35'],
    ],
    notebook: 'Catatan Basis Data',
    pockets: ['Makan', 'Transportasi', 'Tabungan'],
  },
  en: {
    events: [
      'Morning workout',
      'Database lecture',
      'Group meeting',
      'Football practice',
      'Reading',
    ],
    sleep: 'Sleep',
    lists: ['To do', 'In progress', 'Done'],
    tasks: [
      ['Revise chapter 2', 1, '21:00', null],
      ['Prepare the slides', 0, '18:00', null],
      ['Pay the class fund', 0, '20:00', null],
      ['Send the files', 2, null, '08:10'],
      ['Read chapter 3', 2, null, '09:35'],
    ],
    notebook: 'Database notes',
    pockets: ['Food', 'Transport', 'Savings'],
  },
} as const;

/** Tulisan yang menandakan isi halamannya sudah tampil. */
const READY = {
  id: { today: 'Kuliah Basis Data', tasks: 'Siapkan slide presentasi', money: 'Tabungan' },
  en: { today: 'Database lecture', tasks: 'Prepare the slides', money: 'Savings' },
} as const;

const must = <T>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (result.error || result.data === null || result.data === undefined) {
    throw new Error(result.error?.message ?? 'kosong');
  }
  return result.data;
};

/** Selasa pukul 10.20 WIB di masa lalu: sesi masuk tetap berlaku dan harinya sudah setengah jalan. */
const DAY = '2026-12-29';
const at = (time: string, day = DAY) => new Date(`${day}T${time}:00+07:00`).toISOString();

for (const language of ['id', 'en'] as const) {
  test(`gambar landing ${language}`, async ({ page }) => {
    const service = serviceClient();
    const text = TEXT[language];
    const email = newEmail(`landing-${language}`);
    const password = newPassword();
    const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    const user_id = created.data.user.id;
    must(
      await service
        .from('profiles')
        .update({
          display_name: 'Rani',
          created_at: at('08:00', '2026-12-01'),
          // Dengan lokasi, waktu sholat tampil dan petunjuk mengisinya hilang.
          city: 'Bandung',
          latitude: -6.9175,
          longitude: 107.6191,
        })
        .eq('id', user_id)
        .select('id'),
    );

    await page.clock.setSystemTime(new Date(at('10:20')));
    await signIn(page, email, password);
    await finishOnboarding(page);

    // Pengaturan dari perkenalan harus terkirim dulu, supaya tidak menimpa isian di bawah.
    await page.waitForTimeout(5000);

    const space_id = must(
      await service.from('spaces').select('id').eq('user_id', user_id).limit(1).single(),
    ).id;
    const times = [
      ['06:30', 45],
      ['10:00', 100],
      ['13:00', 60],
      ['16:00', 90],
      ['20:00', 45],
    ] as const;
    must(
      await service
        .from('events')
        .insert(
          times.map(([start_time, duration_minutes], i) => ({
            user_id,
            kind: 'once',
            title: text.events[i] ?? '',
            timezone: 'Asia/Jakarta',
            start_date: DAY,
            start_time,
            duration_minutes,
          })),
        )
        .select('id'),
    );
    // Papan pribadi dan tiga daftarnya sudah dibuat bersama akunnya.
    const board = must(
      await service.from('boards').select('id').eq('space_id', space_id).limit(1).single(),
    );
    const columns = must(
      await service.from('board_columns').select('id').eq('board_id', board.id).order('position'),
    );
    // Nama daftar adalah data pengguna, jadi tidak ikut berganti bahasa sendiri.
    for (const [i, title] of text.lists.entries()) {
      must(
        await service
          .from('board_columns')
          .update({ title })
          .eq('id', columns[i]?.id ?? '')
          .select('id'),
      );
    }
    const cards = text.tasks.map(([title, column, due, done], i) => ({
      user_id,
      space_id,
      board_id: board.id,
      column_id: columns[column]?.id ?? '',
      title,
      position: i + 1,
      due_at: due ? at(due) : null,
      completed_at: done ? at(done) : null,
    }));
    must(await service.from('cards').insert(cards).select('id'));
    const notebook = must(
      await service
        .from('notebooks')
        .insert({ user_id, space_id, title: text.notebook, template: 'lecture', cover: 'sky' })
        .select('id')
        .single(),
    );
    must(
      await service
        .from('notebook_pages')
        .insert({ user_id, space_id, notebook_id: notebook.id, position: 1 })
        .select('id'),
    );
    const activity = must(
      await service
        .from('activity_types')
        .select('id')
        .eq('user_id', user_id)
        .eq('slug', 'belajar')
        .single(),
    );
    must(
      await service
        .from('activity_sessions')
        .insert({
          user_id,
          space_id,
          activity_type_id: activity.id,
          source: 'timer',
          started_at: at('07:45'),
          ended_at: at('09:35'),
          active_seconds: 110 * 60,
        })
        .select('id'),
    );
    const pockets = must(
      await service
        .from('finance_pockets')
        .insert(
          text.pockets.map((name, i) => ({
            user_id,
            name,
            rule: i === 2 ? 'remainder' : 'fixed',
            rule_value: [900_000, 300_000, 0][i] ?? 0,
            priority: i + 1,
            is_daily: i === 0,
          })),
        )
        .select('id, name'),
    );
    const id = (i: number) => pockets.find((p) => p.name === text.pockets[i])?.id ?? '';
    must(
      await service
        .from('finance_incomes')
        .insert({
          user_id,
          amount: 1_500_000,
          received_on: '2026-12-25',
          period_start: '2026-12-25',
          kind: 'salary',
          allocation: { [id(0)]: 900_000, [id(1)]: 300_000, [id(2)]: 300_000 },
        })
        .select('id'),
    );
    must(
      await service
        .from('finance_expenses')
        .insert([
          { user_id, pocket_id: id(0), amount: 185_000, spent_at: at('12:00', '2026-12-27') },
          { user_id, pocket_id: id(1), amount: 60_000, spent_at: at('17:00', '2026-12-28') },
        ])
        .select('id'),
    );
    must(
      await service
        .from('user_settings')
        .update({ finance: { enabled: true, salaryAmount: 1_500_000 } })
        .eq('user_id', user_id)
        .select('user_id'),
    );

    must(
      await service
        .from('events')
        .update({ title: text.sleep })
        .eq('user_id', user_id)
        .eq('kind', 'sleep')
        .select('id'),
    );

    // Bersih dari petunjuk pertama kali, supaya yang terlihat isi harinya.
    await page.evaluate((lang) => {
      const saved = JSON.parse(localStorage.getItem('lb-ui') ?? '{"state":{},"version":0}') as {
        state: object;
      };
      saved.state = { ...saved.state, theme: 'light', language: lang };
      localStorage.setItem('lb-ui', JSON.stringify(saved));
    }, language);

    for (const [name, path, width, height] of [
      ['today', '/', 1360, 850],
      ['tasks', '/focus?view=boards', 390, 844],
      ['money', '/finance', 390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await expect(page.getByText(READY[language][name]).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(width - 3, 3);
      await page.waitForTimeout(2500);
      const png = await page.screenshot({ animations: 'disabled' });
      // Peramban sendiri yang mengubahnya ke WebP, jadi tidak perlu alat tambahan.
      const webp = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext('2d')?.drawImage(image, 0, 0);
        return canvas.toDataURL('image/webp', 0.86).split(',')[1] ?? '';
      }, png.toString('base64'));
      writeFileSync(
        fileURLToPath(
          new URL(`../src/features/landing/assets/app-${name}-${language}.webp`, import.meta.url),
        ),
        Buffer.from(webp, 'base64'),
      );
    }
  });
}

// Di landing gambarnya tampil kurang dari separuh ukuran ini, jadi 1x sudah tajam di layar rapat.
test.use({ deviceScaleFactor: 1, colorScheme: 'light' });
