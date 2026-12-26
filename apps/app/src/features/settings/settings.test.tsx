import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from '@/app/stores/ui-store';
import { FakeGuard } from '@/test/fake-guard';
import { androidPlatformWithWake, FakeSoundMode, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp, TEST_USER } from '@/test/render-app';

afterEach(() => vi.restoreAllMocks());

/** Baris daftar: judulnya tautan atau tombol, keterangannya di sebelahnya. */
const row = (control: HTMLElement) => control.closest('li') as HTMLElement;

describe('Pengaturan di satu halaman (About #172, #238)', () => {
  it('akun, fitur, tampilan, dan aplikasi; keadaannya terbaca tanpa membuka halamannya', async () => {
    const { db } = await renderApp('/settings');
    const account = await screen.findByRole('region', { name: 'Akun' });
    expect(await within(account).findByRole('link', { name: 'Okta' })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(row(within(account).getByRole('button', { name: 'Email' }))).toHaveTextContent(
      'okta@test.local',
    );
    const data = within(account).getByRole('link', { name: 'Data' });
    await waitFor(() => expect(row(data)).toHaveTextContent('Tersimpan baru saja'));
    expect(within(account).getByRole('button', { name: 'Keluar' })).toBeVisible();
    expect(within(screen.getByRole('region', { name: 'Fitur' })).getAllByRole('link')).toHaveLength(
      4,
    );
    const app = screen.getByRole('region', { name: 'Aplikasi' });
    expect(row(within(app).getByRole('button', { name: 'Zona waktu' }))).toHaveTextContent(
      'WIB, Jakarta',
    );
    // Izin Android tidak ada artinya di browser.
    expect(within(app).queryByRole('link', { name: 'Izin di HP ini' })).toBeNull();

    await db.outbox_dead.add({
      table: 'boards',
      rowId: crypto.randomUUID(),
      payload: {},
      code: '42501',
      message: 'row-level security',
      failedAt: '2026-12-22T00:00:00.000Z',
    });
    await waitFor(() => expect(row(data)).toHaveTextContent('1 perubahan perlu diperiksa'));
  });

  it('tema dan bahasa langsung berubah di tempat', async () => {
    const user = userEvent.setup();
    await renderApp('/settings');
    const look = await screen.findByRole('region', { name: 'Tampilan' });
    try {
      await user.click(within(look).getByRole('radio', { name: 'Gelap' }));
      await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
      await user.click(within(look).getByRole('radio', { name: 'English' }));
      expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    } finally {
      useUiStore.getState().setTheme('system');
      useUiStore.getState().setLanguage('id');
      await i18n.changeLanguage('id');
    }
  });

  it('zona waktu dipilih dari daftar, dan bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings');
    const zone = async () => (await db.rows('profiles').get(TEST_USER))?.timezone;
    const button = await screen.findByRole('button', { name: 'Zona waktu' });
    await user.click(button);
    const sheet = await screen.findByRole('dialog', { name: 'Zona waktu' });
    await user.selectOptions(within(sheet).getByLabelText('Pilih zona'), 'WITA (Makassar)');
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    await waitFor(async () => expect(await zone()).toBe('Asia/Makassar'));
    expect(await screen.findByText('Zona waktu jadi WITA')).toBeVisible();
    // Perangkatnya sendiri masih WIB, dan bedanya disebut.
    await waitFor(() =>
      expect(row(button)).toHaveTextContent('WITA, sedangkan perangkat ini memakai WIB'),
    );
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await zone()).toBe('Asia/Jakarta'));
  });

  it('alamat lama dibawa ke halaman yang sekarang memuat isinya', async () => {
    const { router } = await renderApp('/settings/account');
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));
    await router.navigate('/settings/appearance');
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));
    await router.navigate('/settings/schedule');
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings/productivity'));
  });

  it('Kembali pulang ke halaman yang membukanya', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/settings');
    const features = await screen.findByRole('region', { name: 'Fitur' });
    await user.click(within(features).getByRole('link', { name: 'Produktif' }));
    // Semuanya di satu halaman, tanpa tab.
    for (const name of ['Sholat', 'Tidur', 'Fokus', 'Jenis kegiatan'])
      expect(await screen.findByRole('region', { name })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));

    // Dibuka dari Fokus: kembali ke Fokus.
    await router.navigate('/focus?view=log');
    await user.click(await screen.findByRole('link', { name: 'Pengaturan Produktif' }));
    expect(await screen.findByRole('heading', { name: 'Pengaturan Produktif' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute(
      'href',
      '/focus?view=log',
    );
  });
});

describe('Izin di HP ini', () => {
  it('menjelaskan tiap izin, membukanya, dan membaca ulang statusnya', async () => {
    const user = userEvent.setup();
    const guard = new FakeGuard();
    const wake = new FakeWakeAlarm();
    const sound = new FakeSoundMode();
    const platform = androidPlatformWithWake(wake, guard, sound);
    const { router } = await renderApp('/settings', { platform });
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
