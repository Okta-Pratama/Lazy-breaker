import { guardSettingsSchema, newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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

describe('Lazy Guard di web', () => {
  it('belum ada data hari ini → menjelaskan cara kerja Waktu Santai (About #154)', async () => {
    await renderApp('/guard/stats');
    expect(await screen.findByRole('heading', { name: 'Cara kerja Waktu Santai' })).toBeVisible();
    expect(screen.getByText(/Telepon, SMS, maps, dan bank tidak pernah dikunci/)).toBeVisible();
    expect(screen.queryByText('Dari mana angka ini?')).toBeNull();
  });

  it('menampilkan sisa Waktu Santai dan alasan kuota dari data sinkron', async () => {
    const { db } = await renderApp('/guard');
    await seedLedger(db, today());
    expect(
      await screen.findByText('Alarm dan kunci berjalan di aplikasi Lazybreaker'),
    ).toBeInTheDocument();
    const left = await screen.findByRole('link', { name: '50 menit Waktu Santai' });
    expect(screen.getByText('Terpakai 30 dari 80 menit')).toBeInTheDocument();
    await userEvent.click(left);
    expect(await screen.findByRole('img', { name: 'Sisa 50 dari 80 menit' })).toBeInTheDocument();
    expect(screen.getByText('Terpakai 30 dari 80 menit.')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Dari mana angka ini?'));
    expect(screen.getByText('Jatah dasar')).toBeInTheDocument();
    expect(screen.getByText(/mencapai 110% target, jadi jatah dasar ×1.25/)).toBeInTheDocument();
    expect(screen.getByText('Penalti kunci aplikasi dimatikan')).toBeInTheDocument();
    expect(screen.getByText('-15 mnt')).toBeInTheDocument();
  });

  it('Hari Ini ikut menampilkan sisa Waktu Santai begitu ada datanya', async () => {
    const { db } = await renderApp('/');
    const section = await screen.findByRole('region', { name: 'Sejauh ini' });
    expect(within(section).queryByText('Waktu Santai')).toBeNull();
    await seedLedger(db, today());
    expect(await within(section).findByRole('link', { name: 'Waktu Santai' })).toHaveAttribute(
      'href',
      '/guard',
    );
    expect(await within(section).findByText('Sisa 50 mnt')).toBeInTheDocument();
  });

  it('statistik menghitung menit dan blokir', async () => {
    const { db } = await renderApp('/guard/stats');
    await seedLedger(db, today());
    const blocked = await screen.findByText('Diblokir');
    await waitFor(() =>
      expect(within(blocked.parentElement as HTMLElement).getByText('2')).toBeInTheDocument(),
    );
    expect(screen.getByText('com.mobile.legends')).toBeInTheDocument();
  });

  it('pengaturan menyimpan jatah dasar saat field ditinggalkan', async () => {
    const { db } = await renderApp('/settings/guard');
    const field = await screen.findByLabelText('Jatah dasar');
    await userEvent.clear(field);
    await userEvent.type(field, '90');
    fireEvent.blur(field);
    await waitFor(async () => {
      const row = await db.rows('user_settings').get(TEST_USER);
      expect((row?.guard as { baseDailyMinutes?: number }).baseDailyMinutes).toBe(90);
    });
  });
});

describe('Setup Lazy Guard di Windows', () => {
  it('tanpa langkah izin; aplikasi bisa ditambah dari file .exe', async () => {
    const guard = new FakeGuard();
    guard.permissions = {
      usageAccess: true,
      overlay: true,
      notifications: true,
      ignoringBatteryOptimizations: true,
    };
    guard.apps = [{ id: 'steam.exe', label: 'Steam', category: 'game' }];
    guard.protectedApps = ['explorer.exe', 'lazy-breaker.exe'];
    const { db } = await renderApp('/guard/setup', { platform: desktopPlatformWith(guard) });
    await userEvent.click(await screen.findByRole('button', { name: 'Mulai' }));

    // Langsung ke pilih aplikasi: tidak ada izin Android di Windows.
    expect(await screen.findByRole('checkbox', { name: /Steam/ })).toBeChecked();
    expect(
      screen.queryByRole('heading', { name: 'Izin Akses Penggunaan' }),
    ).not.toBeInTheDocument();

    // Exe yang ditolak (mis. Explorer) memberi pesan, daftar tidak berubah.
    guard.picked = new Error('protected');
    await userEvent.click(screen.getByRole('button', { name: 'Pilih file .exe lainnya' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('tidak bisa dibatasi');

    // Exe pilihan sendiri langsung tampil dan tercentang.
    guard.picked = { id: 'genshinimpact.exe', label: 'genshinimpact', category: 'other' };
    await userEvent.click(screen.getByRole('button', { name: 'Pilih file .exe lainnya' }));
    expect(await screen.findByRole('checkbox', { name: /genshinimpact/ })).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Simpan 2 aplikasi' }));
    await waitFor(async () => {
      const apps = await db.rows('guard_apps').toArray();
      expect(
        apps
          .filter((a) => a.is_limited)
          .map((a) => a.app_id)
          .sort(),
      ).toEqual(['genshinimpact.exe', 'steam.exe']);
    });
  });
});

describe('Onboarding Lazy Guard di Android', () => {
  it('penjelasan sebelum tiap izin → pilih aplikasi → kuota → uji blokir', async () => {
    const guard = new FakeGuard();
    const { db } = await renderApp('/guard/setup', { platform: androidPlatformWith(guard) });
    await userEvent.click(await screen.findByRole('button', { name: 'Mulai' }));

    // Akses Penggunaan: penjelasan dulu, Lanjut baru muncul setelah izin diberikan.
    expect(
      await screen.findByRole('heading', { name: 'Izin Akses Penggunaan' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lanjut' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lewati' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan Akses Penggunaan' }));
    expect(guard.opened).toEqual(['usageAccess']);
    guard.permissions.usageAccess = true;
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(await screen.findByText('Izin sudah diberikan.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

    expect(
      await screen.findByRole('heading', { name: 'Izin Tampil di Atas Aplikasi Lain' }),
    ).toBeInTheDocument();
    guard.permissions.overlay = true;
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Lanjut' }));

    // Notifikasi sudah diizinkan di FakeGuard.
    expect(await screen.findByRole('heading', { name: 'Izin Notifikasi' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Lanjut' }));

    expect(
      await screen.findByRole('heading', { name: 'Pastikan kunci aplikasi tetap menyala' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Panduan untuk xiaomi')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lewati' }));

    // Saran tercentang: game, sosial, video. Bank tidak; telepon & Lazy Breaker tidak tampil.
    expect(await screen.findByRole('checkbox', { name: /Mobile Legends/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Instagram/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /BSI Mobile/ })).not.toBeChecked();
    expect(screen.queryByText('com.google.android.dialer')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: /YouTube/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Simpan 2 aplikasi' }));
    await waitFor(async () => {
      const apps = await db.rows('guard_apps').toArray();
      expect(
        apps
          .filter((a) => a.is_limited)
          .map((a) => a.app_id)
          .sort(),
      ).toEqual(['com.instagram.android', 'com.mobile.legends']);
    });

    const base = await screen.findByLabelText('Jatah dasar');
    await userEvent.clear(base);
    await userEvent.type(base, '45');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan & lanjut' }));
    await waitFor(async () => {
      const row = await db.rows('user_settings').get(TEST_USER);
      expect((row?.guard as { baseDailyMinutes?: number }).baseDailyMinutes).toBe(45);
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Coba blokir' }));
    await waitFor(() => expect(guard.testBlocks).toBe(1));
    expect(guard.status.enabled).toBe(true);
  });
});

describe('Selalu diizinkan', () => {
  it('menambah aplikasi bank ke daftar yang tidak pernah diblokir', async () => {
    const guard = new FakeGuard();
    const { db } = await renderApp('/settings/guard', { platform: androidPlatformWith(guard) });
    const select = await screen.findByLabelText('Tambah aplikasi');
    await screen.findByRole('option', { name: 'BSI Mobile' });
    await userEvent.selectOptions(select, 'id.co.bankbsi');
    await userEvent.click(screen.getByRole('button', { name: 'Tambah' }));
    await waitFor(async () => {
      const row = await db.rows('user_settings').get(TEST_USER);
      expect((row?.guard as { alwaysAllowed?: string[] }).alwaysAllowed).toContain('id.co.bankbsi');
    });
    expect(
      await screen.findByRole('button', { name: 'Hapus BSI Mobile dari daftar' }),
    ).toBeInTheDocument();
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
    const section = await screen.findByRole('region', { name: 'HP senyap' });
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
