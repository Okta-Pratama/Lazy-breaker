import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

describe('Hari Ini untuk pengguna baru (About #154)', () => {
  it('menyapa dengan nama dan menampilkan "Mulai di sini" yang tercentang dari data', async () => {
    const app = await renderApp('/');
    expect(await screen.findByText(/^Selamat (pagi|siang|sore|malam), Okta$/)).toBeVisible();

    const guide = await screen.findByRole('region', { name: 'Mulai di sini' });
    expect(within(guide).getByText('0 dari 3 selesai')).toBeVisible();
    expect(within(guide).getByRole('link', { name: /Buat jadwal pertamamu/ })).toHaveAttribute(
      'href',
      '/schedule/new',
    );

    const settings = await app.db.rows('user_settings').get(TEST_USER);
    if (!settings) throw new Error('settings belum ada');
    await app.db.rows('user_settings').put({ ...settings, finance: { enabled: true } });
    expect(await within(guide).findByText('1 dari 3 selesai')).toBeVisible();
    expect(within(guide).getAllByRole('link')[2]).toHaveTextContent('Atur keuangan (selesai)');
  });

  it('bisa ditutup dan tetap tertutup', async () => {
    const app = await renderApp('/');
    const guide = await screen.findByRole('region', { name: 'Mulai di sini' });
    await userEvent.click(
      within(guide).getByRole('button', { name: 'Tutup panduan Mulai di sini' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Mulai di sini' })).not.toBeInTheDocument(),
    );
    const settings = await app.db.rows('user_settings').get(TEST_USER);
    expect(settings?.ui).toMatchObject({ gettingStartedDismissed: true });
  });
});
