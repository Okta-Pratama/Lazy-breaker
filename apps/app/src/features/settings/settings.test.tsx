import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeGuard } from '@/test/fake-guard';
import { androidPlatformWithWake, FakeSoundMode, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp } from '@/test/render-app';

afterEach(() => vi.restoreAllMocks());

describe('Pengaturan dikelompokkan (About #172)', () => {
  it('akun, fitur, dan aplikasi; keadaannya terbaca tanpa membuka halamannya', async () => {
    const { db } = await renderApp('/settings');
    const account = await screen.findByRole('region', { name: 'Akun' });
    expect(await within(account).findByRole('link', { name: /Okta/ })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(
      within(account).getByRole('link', { name: /Email dan kata sandi.*okta@test.local/ }),
    ).toHaveAttribute('href', '/settings/account');
    expect(
      await within(account).findByRole('link', { name: /Data dan sinkron.*Tersimpan/ }),
    ).toBeVisible();
    const features = screen.getByRole('region', { name: 'Fitur' });
    expect(within(features).getAllByRole('link')).toHaveLength(4);
    const app = screen.getByRole('region', { name: 'Aplikasi' });
    expect(within(app).getByRole('link', { name: /Tampilan dan bahasa/ })).toHaveTextContent(
      'Ikut perangkat, Bahasa Indonesia',
    );
    // Izin Android tidak ada artinya di browser.
    expect(within(app).queryByRole('link', { name: /Izin di HP ini/ })).toBeNull();

    await db.outbox_dead.add({
      table: 'boards',
      rowId: crypto.randomUUID(),
      payload: {},
      code: '42501',
      message: 'row-level security',
      failedAt: '2026-12-22T00:00:00.000Z',
    });
    expect(await within(account).findByText('1 perubahan ditolak server')).toBeVisible();
  });

  it('Kembali pulang ke halaman yang membukanya, juga setelah pindah tab', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/settings');
    const features = await screen.findByRole('region', { name: 'Fitur' });
    await user.click(within(features).getByRole('link', { name: /^Produktif/ }));
    const tabs = await screen.findByRole('group', { name: 'Bagian pengaturan Produktif' });
    await user.click(within(tabs).getByRole('radio', { name: 'Fokus' }));
    expect(await screen.findByLabelText('Jenis baru')).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));

    // Dibuka langsung dari fiturnya: kembali ke fitur itu.
    await router.navigate('/settings/productivity');
    expect(await screen.findByRole('link', { name: 'Kembali' })).toHaveAttribute(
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
    expect(await screen.findByText('2 dari 8 diberikan')).toBeVisible();

    await router.navigate('/settings/permissions');
    expect(await screen.findByText(/tidak disimpan, dan tidak dikirim/)).toBeVisible();
    expect(screen.getAllByText('Diberikan')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Izinkan Kamera' }));
    expect(wake.opened).toEqual(['camera']);
    await waitFor(() => expect(screen.getAllByText('Diberikan')).toHaveLength(3));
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
    expect(screen.getAllByText('Diberikan')).toHaveLength(1);
  });
});
