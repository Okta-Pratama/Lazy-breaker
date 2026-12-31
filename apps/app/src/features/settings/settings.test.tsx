import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from '@/app/stores/ui-store';
import { FakeGuard } from '@/test/fake-guard';
import { androidPlatformWithWake, FakeSoundMode, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp, TEST_USER } from '@/test/render-app';

afterEach(() => vi.restoreAllMocks());

/** Baris daftar: judulnya tautan, keterangannya di sebelahnya. */
const row = (control: HTMLElement) => control.closest('li') as HTMLElement;

/** Layar PC. jsdom selalu menjawab "tidak cocok", jadi tes lain melihat susunan HP. */
const wideScreen = () =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes('min-width'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );

describe('Daftar bagian Pengaturan di HP (About #260)', () => {
  it('pilihan yang sedang berlaku terbaca tanpa membuka halamannya', async () => {
    const { db } = await renderApp('/settings');
    const list = await screen.findByRole('navigation', { name: 'Bagian pengaturan' });
    expect(within(list).getAllByRole('link')).toHaveLength(10);
    const note = (name: string) => row(within(list).getByRole('link', { name }));
    expect(note('Umum')).toHaveTextContent('Ikut perangkat, Bahasa Indonesia');
    await waitFor(() => expect(note('Fokus')).toHaveTextContent(/25\smenit, target 3\sjam sehari/));
    expect(note('Sholat & tidur')).toHaveTextContent('Kota belum dipilih, jam tidur belum diisi');
    await waitFor(() => expect(note('Keuangan')).toHaveTextContent('Gajian tanggal 25'));
    await waitFor(() => expect(note('Akun & data')).toHaveTextContent('Tersimpan baru saja'));

    await db.outbox_dead.add({
      table: 'boards',
      rowId: crypto.randomUUID(),
      payload: {},
      code: '42501',
      message: 'row-level security',
      failedAt: '2026-12-22T00:00:00.000Z',
    });
    await waitFor(() =>
      expect(note('Akun & data')).toHaveTextContent('1 perubahan perlu diperiksa'),
    );
  });

  it('alamat lama dibawa ke bagian yang sekarang memuat isinya', async () => {
    const { router } = await renderApp('/settings');
    for (const [old, now] of [
      ['productivity', 'focus'],
      ['schedule', 'prayer'],
      ['sync', 'account'],
      ['appearance', 'general'],
    ] as const) {
      await router.navigate(`/settings/${old}`);
      await waitFor(() => expect(router.state.location.pathname).toBe(`/settings/${now}`));
    }
  });

  it('Kembali pulang ke halaman yang membukanya', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/settings');
    await user.click(await screen.findByRole('link', { name: 'Fokus' }));
    for (const name of ['Timer', 'Target', 'Jenis kegiatan'])
      expect(await screen.findByRole('region', { name })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));

    // Dibuka dari Produktif: bagian yang sesuai tabnya, lalu kembali ke sana.
    await router.navigate('/focus?view=boards');
    await user.click(await screen.findByRole('link', { name: 'Pengaturan Fokus' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Fokus' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute(
      'href',
      '/focus?view=boards',
    );
    await router.navigate('/focus');
    expect(await screen.findByRole('link', { name: 'Pengaturan Sholat & tidur' })).toHaveAttribute(
      'href',
      '/settings/prayer',
    );
  });
});

describe('Pengaturan di PC (About #260)', () => {
  it('daftarnya selalu ada di kiri, dan bagian yang dibuka ditandai', async () => {
    wideScreen();
    const user = userEvent.setup();
    const { router } = await renderApp('/settings');
    const list = await screen.findByRole('navigation', { name: 'Bagian pengaturan' });
    expect(screen.getByRole('heading', { level: 1, name: 'Pengaturan' })).toBeVisible();
    // Langsung bagian pertamanya, bukan halaman kosong.
    expect(screen.getByRole('region', { name: 'Tampilan' })).toBeVisible();
    expect(within(list).getByRole('link', { name: 'Umum' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.click(within(list).getByRole('link', { name: 'Akun & data' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings/account'));
    expect(await screen.findByRole('region', { name: 'Akun' })).toBeVisible();
    const after = screen.getByRole('navigation', { name: 'Bagian pengaturan' });
    expect(within(after).getByRole('link', { name: 'Akun & data' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.queryByRole('link', { name: 'Kembali' })).toBeNull();
  });
});

describe('Pengaturan › Umum', () => {
  it('tema dan bahasa langsung berubah di tempat', async () => {
    const user = userEvent.setup();
    await renderApp('/settings/general');
    const look = await screen.findByRole('region', { name: 'Tampilan' });
    // Izin Android tidak ada artinya di browser.
    expect(screen.queryByRole('link', { name: 'Izin di HP ini' })).toBeNull();
    try {
      await user.click(within(look).getByRole('radio', { name: 'Gelap' }));
      await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
      await user.click(within(look).getByRole('radio', { name: 'English' }));
      expect(await screen.findByRole('heading', { level: 1, name: 'General' })).toBeVisible();
    } finally {
      useUiStore.getState().setTheme('system');
      useUiStore.getState().setLanguage('id');
      await i18n.changeLanguage('id');
    }
  });

  it('zona waktu tersimpan saat dipilih, dan bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/general');
    const zone = async () => (await db.rows('profiles').get(TEST_USER))?.timezone;
    const field = await screen.findByLabelText('Zona waktu');
    await user.selectOptions(field, 'WITA (Makassar)');
    await waitFor(async () => expect(await zone()).toBe('Asia/Makassar'));
    expect(await screen.findByText('Zona waktu jadi WITA')).toBeVisible();
    // Perangkatnya sendiri masih WIB, dan bedanya disebut.
    await waitFor(() => expect(field).toHaveAccessibleDescription('Perangkat ini memakai WIB'));
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await zone()).toBe('Asia/Jakarta'));
  });
});

describe('Izin di HP ini', () => {
  it('menjelaskan tiap izin, membukanya, dan membaca ulang statusnya', async () => {
    const user = userEvent.setup();
    const guard = new FakeGuard();
    const wake = new FakeWakeAlarm();
    const sound = new FakeSoundMode();
    const platform = androidPlatformWithWake(wake, guard, sound);
    const { router } = await renderApp('/settings/general', { platform });
    // Notifikasi dan Jangan Ganggu sudah diberikan.
    expect(await screen.findByText('2 dari 8 diizinkan')).toBeVisible();

    await router.navigate('/settings/permissions');
    // Yang belum didahulukan; yang sudah tinggal daftar tanpa tombol.
    const given = await screen.findByRole('region', { name: 'Sudah diizinkan' });
    expect(within(given).getAllByRole('listitem')).toHaveLength(2);
    expect(within(given).queryByRole('button')).toBeNull();
    expect(screen.getByText(/tidak disimpan, dan tidak dikirim/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Izinkan Kamera' }));
    expect(wake.opened).toEqual(['camera']);
    await waitFor(() => expect(within(given).getAllByRole('listitem')).toHaveLength(3));
    await user.click(screen.getByRole('button', { name: 'Izinkan Akses penggunaan' }));
    expect(guard.opened).toEqual(['usageAccess']);
  });

  it('satu izin yang gagal dibaca tidak menyembunyikan yang lain', async () => {
    const sound = new FakeSoundMode();
    sound.hasAccess = () => Promise.reject(new Error('plugin tidak ada'));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const platform = androidPlatformWithWake(new FakeWakeAlarm(), new FakeGuard(), sound);
    await renderApp('/settings/permissions', { platform });
    expect(await screen.findByRole('button', { name: 'Izinkan Jangan Ganggu' })).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Sudah diizinkan' })).getAllByRole('listitem'),
    ).toHaveLength(1);
  });
});
