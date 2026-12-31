import { guardSettingsSchema, newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { currentDeviceId } from '@/app/data/device';
import { androidPlatformWith, desktopPlatformWith, FakeGuard } from '@/test/fake-guard';
import { androidPlatformWithWake, FakeSoundMode, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp, TEST_USER } from '@/test/render-app';

const deps = () => ({ now: Date.now, newId, userId: () => TEST_USER });
/** Jadwal mingguan tanpa akhir. */
const EVENT = {
  kind: 'recurring',
  description: null,
  color: null,
  icon: null,
  timezone: 'Asia/Jakarta',
  start_date: '2026-09-07',
  start_time: '07:00:00',
  duration_minutes: 90,
  all_day: false,
  rrule: 'FREQ=WEEKLY;BYDAY=MO',
  until_date: null,
  anchor_event_id: null,
  anchor_offset_minutes: null,
  chain_order: null,
  priority: 2,
  guard_mode: 'none',
  reminder_offsets: [],
  location: null,
  is_active: true,
} as const;
const DEVICE = '44444444-4444-4444-8444-444444444444';

/** Hari produktif hari ini (zona Asia/Jakarta, awal hari 04:00) sama seperti layar. */
function today(): string {
  const local = new Date(Date.now() + 7 * 3_600_000 - 4 * 3_600_000);
  return local.toISOString().slice(0, 10);
}

async function seedLedger(db: LazyBreakerDb, day: string) {
  const repo = createRepository(db, 'quota_ledger', deps());
  const row = (reason: RowOf<'quota_ledger'>['reason'], delta: number, note: string | null) =>
    repo.create({
      ledger_date: day,
      delta_minutes: delta,
      reason,
      ref_table: null,
      ref_id: null,
      note,
      created_by: 'engine',
    });
  await row('base', 75, '{"ratio":1.1,"multiplier":1.25}');
  await row('earned_productive', 20, null);
  await row('penalty_guard_off', -15, null);
  await createRepository(db, 'app_usage_daily', deps()).create({
    device_id: DEVICE,
    usage_date: day,
    app_id: 'com.mobile.legends',
    foreground_seconds: 1800,
    launches: 3,
    blocked_count: 2,
    is_limited: true,
  });
}

/** Aplikasi yang dibatasi di perangkat [deviceId]. */
const addApp = (db: LazyBreakerDb, deviceId: string, patch: Partial<RowOf<'guard_apps'>> = {}) =>
  createRepository(db, 'guard_apps', deps()).create({
    device_id: deviceId,
    app_id: 'com.mobile.legends',
    display_name: 'Mobile Legends',
    category: 'game',
    is_limited: true,
    daily_cap_minutes: null,
    ...patch,
  });

const guardOf = async (db: LazyBreakerDb) =>
  guardSettingsSchema.parse((await db.rows('user_settings').get(TEST_USER))?.guard ?? {});

const limitedIds = async (db: LazyBreakerDb) =>
  (await db.rows('guard_apps').toArray())
    .filter((a) => a.is_limited)
    .map((a) => a.app_id)
    .sort();

/** Kembali dari layar pengaturan Android. */
const comeBack = () =>
  act(() => {
    window.dispatchEvent(new Event('focus'));
  });

const ALL_GRANTED = {
  usageAccess: true,
  overlay: true,
  notifications: true,
  ignoringBatteryOptimizations: true,
};

/** HP yang kuncinya sudah dipasang: semua izin ada dan satu aplikasi dibatasi. */
async function installed(path: string, set: (guard: FakeGuard) => void = () => undefined) {
  const guard = new FakeGuard();
  guard.permissions = { ...ALL_GRANTED };
  guard.status = { ...guard.status, enabled: true, running: true, canBlock: true };
  set(guard);
  const platform = androidPlatformWith(guard);
  const app = await renderApp(path, { platform });
  const deviceId = await currentDeviceId(platform, TEST_USER, Date.now());
  await addApp(app.db, deviceId);
  return { ...app, guard, deviceId };
}

describe('Waktu Santai di web', () => {
  it('belum ada data → menjelaskan cara kerjanya saja (About #154)', async () => {
    await renderApp('/guard/stats');
    expect(await screen.findByRole('heading', { name: 'Cara kerja Waktu Santai' })).toBeVisible();
    expect(screen.getByText(/Telepon, SMS, dan peta tidak pernah dikunci/)).toBeVisible();
    expect(screen.queryByRole('region', { name: '7 hari terakhir' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Atur kunci aplikasi' })).toBeNull();
  });

  it('sisa hari ini di Alarm & Kunci, lalu asal jatahnya di halaman Waktu Santai', async () => {
    const { db } = await renderApp('/guard');
    await seedLedger(db, today());
    const lock = await screen.findByRole('region', { name: 'Waktu Santai' });
    expect(await within(lock).findByText(/^50\smnt/)).toHaveTextContent(/tersisa$/);
    expect(within(lock).getByText(/^Terpakai 30\smnt$/)).toBeInTheDocument();
    expect(within(lock).getByText(/^Jatah 1\sjam\s20\smnt$/)).toBeInTheDocument();
    await userEvent.click(within(lock).getByRole('link', { name: 'Rincian' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Waktu Santai tersisa' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^50\smnt$/)).toBeInTheDocument();
    expect(
      screen.getByText('Terpakai 30 mnt dari 1 jam 20 mnt, dihitung dari semua perangkatmu.'),
    ).toBeInTheDocument();
    const why = screen.getByRole('region', { name: 'Jatah hari ini' });
    expect(within(why).getByText('Jatah harian')).toBeInTheDocument();
    expect(
      within(why).getByText('Bertambah, karena minggu lalu targetmu tercapai 110%.'),
    ).toBeInTheDocument();
    expect(within(why).getByText('Kunci mati kemarin')).toBeInTheDocument();
    expect(within(why).getByText('-15 mnt')).toBeInTheDocument();
  });

  it('lewat dari jatah disebut berapa lewatnya, bukan "0 menit"', async () => {
    const { db } = await renderApp('/guard/stats');
    await seedLedger(db, today());
    await createRepository(db, 'app_usage_daily', deps()).create({
      device_id: DEVICE,
      usage_date: today(),
      app_id: 'com.instagram.android',
      foreground_seconds: 7200,
      launches: 1,
      blocked_count: 0,
      is_limited: true,
    });
    expect(await screen.findByText(/^1\sjam\s10\smnt$/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Waktu Santai lewat' })).toBeInTheDocument();
    expect(screen.getByText('Merah: lewat dari jatah hari itu.')).toBeInTheDocument();
  });

  it('Hari Ini ikut menampilkan sisa Waktu Santai begitu ada datanya', async () => {
    const { db } = await renderApp('/');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Tutup panduan Mulai dari sini' }),
    );
    const section = await screen.findByRole('region', { name: 'Ringkasan' });
    expect(within(section).queryByText('Waktu Santai')).toBeNull();
    await seedLedger(db, today());
    expect(await within(section).findByRole('link', { name: 'Waktu Santai' })).toHaveAttribute(
      'href',
      '/guard',
    );
    expect(await within(section).findByText('Sisa 50 mnt')).toBeInTheDocument();
  });

  it('tujuh hari terakhir: rincian hari yang dipilih, berapa kali ditutup, dan aplikasinya', async () => {
    const { db } = await renderApp('/guard/stats');
    await seedLedger(db, today());
    const week = await screen.findByRole('region', { name: '7 hari terakhir' });
    expect(
      await within(week).findByText(/^Hari ini, 30\smnt dari jatah 1\sjam\s20\smnt$/),
    ).toBeVisible();
    const days = within(week).getAllByRole('radio');
    expect(days).toHaveLength(7);
    await userEvent.click(days[0] as HTMLElement);
    expect(within(week).getByText(/, tidak dibuka$/)).toBeVisible();
    const blocked = within(week).getByText('Ditutup karena terkunci').closest('li');
    expect(within(blocked as HTMLElement).getByText('2 kali')).toBeInTheDocument();
    const apps = screen.getByRole('region', { name: 'Aplikasi yang paling lama' });
    expect(within(apps).getByText('com.mobile.legends')).toBeInTheDocument();
  });
});

describe('Aplikasi yang dibatasi', () => {
  it('sakelar melepas batasnya, dan bisa diurungkan', async () => {
    const { db } = await renderApp('/guard/apps');
    await addApp(db, DEVICE);
    const toggle = await screen.findByRole('switch', { name: 'Batasi Mobile Legends' });
    expect(screen.getByText('Game')).toBeInTheDocument();
    await userEvent.click(toggle);
    expect(await screen.findByText('Game, tidak dibatasi')).toBeInTheDocument();
    expect(await limitedIds(db)).toEqual([]);
    await userEvent.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await limitedIds(db)).toEqual(['com.mobile.legends']));
  });

  it('mengetuk namanya: batas sendiri dipilih dari daftar', async () => {
    const { db } = await renderApp('/guard/apps');
    await addApp(db, DEVICE);
    await userEvent.click(await screen.findByRole('button', { name: 'Mobile Legends' }));
    const sheet = await screen.findByRole('dialog', { name: 'Mobile Legends' });
    expect(within(sheet).getByRole('radio', { name: 'Ikut Waktu Santai saja' })).toBeChecked();
    await userEvent.click(within(sheet).getByRole('radio', { name: /^30\smnt$/ }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Game, paling lama 30 mnt sehari')).toBeInTheDocument();
    expect((await db.rows('guard_apps').toArray())[0]?.daily_cap_minutes).toBe(30);
  });
});

describe('Pengaturan kunci', () => {
  it('jatah dan peringatannya dipilih dari daftar dan langsung tersimpan', async () => {
    const { db } = await renderApp('/settings/guard');
    await userEvent.selectOptions(await screen.findByLabelText('Jatah tiap hari'), '90');
    await waitFor(async () => expect((await guardOf(db)).baseDailyMinutes).toBe(90));
    await userEvent.selectOptions(screen.getByLabelText('Beri tahu sebelum habis'), '10,5');
    await waitFor(async () => expect((await guardOf(db)).warnBeforeMinutes).toEqual([10, 5]));
    await userEvent.selectOptions(screen.getByLabelText('Beri tahu sebelum habis'), 'Tidak usah');
    await waitFor(async () => expect((await guardOf(db)).warnBeforeMinutes).toEqual([]));
  });

  it('Kunci malam ditulis sebagai kalimat; isiannya baru terbuka bila mau diubah', async () => {
    const { db } = await renderApp('/settings/guard');
    const night = await screen.findByRole('region', { name: 'Kunci malam' });
    expect(within(night).getByText(/^Mulai 20\.00, aplikasi terkunci/)).toBeVisible();
    expect(within(night).queryByLabelText('Mulai jam')).toBeNull();
    await userEvent.click(within(night).getByRole('button', { name: 'Ubah aturannya' }));
    await userEvent.selectOptions(within(night).getByLabelText('Terbuka lagi setelah fokus'), '45');
    expect(await within(night).findByText(/Terbuka lagi setelah fokus 45\smenit\.$/)).toBeVisible();
    await userEvent.click(within(night).getByRole('switch', { name: 'Kunci malam' }));
    await waitFor(async () =>
      expect((await guardOf(db)).lazyLock).toMatchObject({
        enabled: false,
        unlockSessionMinutes: 45,
      }),
    );
    await waitFor(() =>
      expect(within(night).queryByRole('button', { name: 'Ubah aturannya' })).toBeNull(),
    );
  });

  it('aplikasi bank yang ditambahkan disimpan beserta namanya, dan bisa dihapus lagi', async () => {
    const guard = new FakeGuard();
    const { db } = await renderApp('/settings/guard', { platform: androidPlatformWith(guard) });
    const select = await screen.findByLabelText('Tambah aplikasi');
    await userEvent.selectOptions(select, 'id.co.bankbsi');
    await userEvent.click(screen.getByRole('button', { name: 'Tambah' }));
    await waitFor(async () =>
      expect(await guardOf(db)).toMatchObject({
        alwaysAllowed: expect.arrayContaining(['id.co.bankbsi']) as string[],
        allowedNames: { 'id.co.bankbsi': 'BSI Mobile' },
      }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Hapus BSI Mobile dari daftar' }),
    );
    await waitFor(async () =>
      expect((await guardOf(db)).alwaysAllowed).not.toContain('id.co.bankbsi'),
    );
  });

  it('di perangkat lain aplikasinya tetap disebut namanya, bukan id paketnya', async () => {
    const { db } = await renderApp('/settings/guard');
    await screen.findByRole('region', { name: 'Selalu boleh dibuka' });
    const settings = await db.rows('user_settings').get(TEST_USER);
    await createRepository(db, 'user_settings', deps()).update(TEST_USER, {
      guard: {
        ...(settings?.guard as object),
        alwaysAllowed: ['com.android.dialer', 'com.google.android.apps.maps', 'id.co.bankbsi'],
        allowedNames: { 'id.co.bankbsi': 'BSI Mobile' },
      },
    });
    expect(await screen.findByText('BSI Mobile')).toBeInTheDocument();
    expect(screen.queryByText(/com\.android\.dialer|id\.co\.bankbsi/)).toBeNull();
  });
});

describe('Kunci di HP ini', () => {
  it('kunci yang mati disebutkan, dan bisa dinyalakan dari situ', async () => {
    const { guard } = await installed('/guard', (g) => {
      g.status = { ...g.status, enabled: false, running: false };
    });
    const lock = await screen.findByRole('region', { name: 'Waktu Santai' });
    expect(
      await within(lock).findByText(
        'Kunci di perangkat ini mati, jadi semua aplikasi bisa dibuka.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(lock).getByRole('button', { name: 'Nyalakan' }));
    expect(await screen.findByText('Kunci aplikasi menyala')).toBeInTheDocument();
    expect(guard.status.enabled).toBe(true);
    await waitFor(() =>
      expect(within(lock).queryByRole('button', { name: 'Nyalakan' })).toBeNull(),
    );
  });

  it('menyala: tidak ada pemberitahuan apa pun di halamannya', async () => {
    await installed('/guard');
    const lock = await screen.findByRole('region', { name: 'Waktu Santai' });
    expect(await within(lock).findByRole('listitem')).toHaveTextContent('Belum dibuka');
    expect(within(lock).queryByRole('status')).toBeNull();
  });

  it('mematikannya ditanya dulu, dengan potongannya', async () => {
    const { guard } = await installed('/settings/guard');
    const toggle = await screen.findByRole('switch', { name: 'Kunci aplikasi' });
    await waitFor(() => expect(toggle).toBeChecked());
    await userEvent.click(toggle);
    const dialog = await screen.findByRole('alertdialog', { name: 'Matikan kunci aplikasi?' });
    expect(
      within(dialog).getByText(/Waktu Santai besok berkurang 30\smenit\.$/),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Batal' }));
    expect(guard.status.enabled).toBe(true);

    await userEvent.click(toggle);
    await userEvent.click(await screen.findByRole('button', { name: 'Matikan' }));
    expect(await screen.findByText('Kunci aplikasi mati')).toBeInTheDocument();
    expect(guard.status.enabled).toBe(false);
  });

  it('kurang satu izin: langsung ke izin itu, lalu kuncinya menyala sendiri', async () => {
    const { guard, router } = await installed('/guard', (g) => {
      g.permissions.overlay = false;
    });
    await userEvent.click(await screen.findByRole('link', { name: 'Lengkapi izin' }));
    expect(
      await screen.findByRole('heading', { name: 'Tampil di atas aplikasi lain' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Langkah/)).toBeNull();

    // Kembali tanpa mengizinkan: disebut apa yang harus dicari.
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    expect(guard.opened).toEqual(['overlay']);
    comeBack();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Belum diizinkan. Buka lagi, cari Lazybreaker, lalu nyalakan.',
    );

    guard.permissions.overlay = true;
    comeBack();
    await waitFor(() => expect(router.state.location.pathname).toBe('/guard'));
    expect(await screen.findByText('Kunci aplikasi menyala')).toBeInTheDocument();
  });
});

describe('Memasang kunci di Windows', () => {
  it('tanpa langkah izin; aplikasi bisa ditambah dari file .exe', async () => {
    const guard = new FakeGuard();
    guard.permissions = { ...ALL_GRANTED };
    guard.apps = [{ id: 'steam.exe', label: 'Steam', category: 'game' }];
    guard.protectedApps = ['explorer.exe', 'lazy-breaker.exe'];
    const { db } = await renderApp('/guard/setup', { platform: desktopPlatformWith(guard) });
    expect(await screen.findByText('Langkah 1 dari 4')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mulai' }));

    // Langsung ke pilih aplikasi: tidak ada izin Android di Windows.
    expect(await screen.findByRole('checkbox', { name: 'Steam' })).toBeChecked();

    // Exe yang ditolak (mis. Explorer) memberi pesan, daftar tidak berubah.
    guard.picked = new Error('protected');
    await userEvent.click(screen.getByRole('button', { name: 'Pilih file .exe lainnya' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('tidak bisa dibatasi');

    // Exe pilihan sendiri langsung tampil dan tercentang.
    guard.picked = { id: 'genshinimpact.exe', label: 'genshinimpact', category: 'other' };
    await userEvent.click(screen.getByRole('button', { name: 'Pilih file .exe lainnya' }));
    expect(await screen.findByRole('checkbox', { name: 'genshinimpact' })).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Batasi 2 aplikasi' }));
    await waitFor(async () =>
      expect(await limitedIds(db)).toEqual(['genshinimpact.exe', 'steam.exe']),
    );
  });
});

describe('Memasang kunci di Android', () => {
  it('penjelasan sebelum tiap izin → pilih aplikasi → jatah → coba kunci', async () => {
    const guard = new FakeGuard();
    const { db, router } = await renderApp('/guard/setup', {
      platform: androidPlatformWith(guard),
    });
    // Notifikasi sudah diizinkan di FakeGuard, jadi tujuh langkah, bukan delapan.
    expect(await screen.findByText('Langkah 1 dari 7')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mulai' }));

    // Akses penggunaan wajib: tidak ada tombol untuk melewatinya, dan lanjut sendiri begitu ada.
    expect(await screen.findByRole('heading', { name: 'Akses penggunaan' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lanjut' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nanti saja' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    expect(guard.opened).toEqual(['usageAccess']);
    guard.permissions.usageAccess = true;
    comeBack();
    expect(
      await screen.findByRole('heading', { name: 'Tampil di atas aplikasi lain' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Akses penggunaan sudah diizinkan.')).toBeInTheDocument();

    // Tombol kembali mundur satu langkah, bukan keluar.
    await userEvent.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('heading', { name: 'Akses penggunaan' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Lanjut' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Buka pengaturan' }));
    guard.permissions.overlay = true;
    comeBack();

    expect(
      await screen.findByRole('heading', { name: 'Jaga kunci tetap menyala' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Khusus HP Xiaomi')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nanti saja' }));

    // Saran tercentang: game, sosial, video. Bank tidak; telepon & Lazybreaker tidak tampil.
    expect(await screen.findByRole('checkbox', { name: 'Mobile Legends' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Instagram' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'BSI Mobile' })).not.toBeChecked();
    expect(screen.queryByText('com.google.android.dialer')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'YouTube' }));
    await userEvent.click(screen.getByRole('button', { name: 'Batasi 2 aplikasi' }));
    await waitFor(async () =>
      expect(await limitedIds(db)).toEqual(['com.instagram.android', 'com.mobile.legends']),
    );

    await userEvent.click(await screen.findByRole('radio', { name: /^45\smnt$/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await waitFor(async () => expect((await guardOf(db)).baseDailyMinutes).toBe(45));

    await userEvent.click(await screen.findByRole('button', { name: 'Coba kunci' }));
    expect(await screen.findByText('Sekarang buka salah satu aplikasinya.')).toBeInTheDocument();
    expect(guard.testBlocks).toBe(1);
    expect(guard.status.enabled).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Selesai' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/guard'));
  }, 20_000);

  it('izin yang kurang di langkah terakhir punya tombol ke izin itu', async () => {
    const { guard, router } = await installed('/guard/setup?step=test', (g) => {
      g.permissions.usageAccess = false;
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Kuncinya belum bisa menyala, karena izin ini belum diberikan: Akses penggunaan.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Beri izin' }));
    expect(await screen.findByRole('heading', { name: 'Akses penggunaan' })).toBeInTheDocument();
    guard.permissions.usageAccess = true;
    comeBack();
    await waitFor(() => expect(router.state.location.pathname).toBe('/guard'));
  });
});

describe('HP senyap', () => {
  const schedule = (db: LazyBreakerDb, title: string, category: string) =>
    createRepository(db, 'events', deps()).create({
      ...EVENT,
      reminder_offsets: [],
      title,
      category,
    });

  const silence = async (db: LazyBreakerDb) =>
    guardSettingsSchema.parse((await db.rows('user_settings').get(TEST_USER))?.guard ?? {})
      .autoSilence;

  it('tanpa jadwal: tidak ada yang bisa dipilih, hanya ajakan menambah jadwal', async () => {
    await renderApp('/guard');
    const section = await screen.findByRole('region', { name: 'Senyap saat ada jadwal' });
    expect(within(section).getByText('Belum ada jadwal')).toBeInTheDocument();
    expect(within(section).queryByRole('switch')).toBeNull();
    expect(within(section).getByRole('link', { name: 'Tambah jadwal' })).toHaveAttribute(
      'href',
      '/schedule/new',
    );
  });

  it('memilih kategori lain, mengubah suaranya, dan menyimpannya', async () => {
    const { db } = await renderApp('/guard');
    await schedule(db, 'Basis Data', 'kuliah');
    await schedule(db, 'Matematika', 'kuliah');
    await schedule(db, 'Futsal', 'olahraga');
    await userEvent.click(await screen.findByRole('button', { name: 'Senyap saat ada jadwal' }));
    const sheet = await screen.findByRole('dialog', { name: 'Senyap saat ada jadwal' });
    await userEvent.selectOptions(
      within(sheet).getByRole('combobox', { name: 'Suara saat Kuliah' }),
      'Getar',
    );
    await waitFor(async () => expect((await silence(db)).categories.kuliah).toBe('vibrate'));

    await userEvent.click(within(sheet).getByRole('button', { name: 'Pilih yang lain' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Olahraga' }));
    expect(screen.getByText('2 jadwal')).toBeInTheDocument();
    // Tidak punya jadwal tidur, jadi tidak ditawarkan.
    expect(screen.queryByRole('checkbox', { name: 'Tidur' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Simpan, 2 dipilih' }));
    // Pilihan kategori yang sedang tidak punya jadwal tetap tersimpan untuk nanti.
    await waitFor(async () =>
      expect((await silence(db)).categories).toEqual({
        kuliah: 'vibrate',
        kerja: 'vibrate',
        sholat: 'silent',
        tidur: 'silent',
        olahraga: 'silent',
      }),
    );
  });

  it('di HP: izin dijelaskan dulu; menyala dan terkirim setelah izin diberikan', async () => {
    const sound = new FakeSoundMode();
    sound.access = false;
    const { db } = await renderApp('/guard', {
      platform: androidPlatformWithWake(new FakeWakeAlarm(), new FakeGuard(), sound),
    });
    await schedule(db, 'Basis Data', 'kuliah');
    const toggle = await screen.findByRole('switch', { name: 'Nyalakan senyap saat ada jadwal' });
    await waitFor(() => expect(sound.applied.length).toBeGreaterThan(0), { timeout: 5_000 });
    await userEvent.click(toggle);
    await userEvent.click(await screen.findByRole('button', { name: 'Buka pengaturan' }));
    expect(sound.opened).toBe(1);
    expect((await silence(db)).enabled).toBe(false);

    sound.access = true;
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(async () => expect((await silence(db)).enabled).toBe(true));
    // Izin yang baru diberikan membuat jam senyap dikirim ulang walau isinya sama.
    await waitFor(() => expect(sound.applied.length).toBeGreaterThan(1), { timeout: 5_000 });
  }, 15_000);
});
