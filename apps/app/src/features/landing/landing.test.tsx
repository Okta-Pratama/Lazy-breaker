import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render-app';
import { downloadLinks } from './lib/downloads';

describe('landing page web', () => {
  it('kunjungan pertama di web → landing; "Coba via web" membuka aplikasi dan diingat', async () => {
    const user = userEvent.setup();
    const { router, unmount } = await renderApp('/', { session: null });
    await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Bikin malas jadi lebih repot daripada produktif.',
      }),
    ).toBeInTheDocument();
    // Tanpa tautan unduhan, tombol unduh menunggu ("Segera hadir").
    const download = screen.getByRole('heading', { name: 'Pakai di mana saja' }).closest('section');
    if (!download) throw new Error('bagian unduh tidak ada');
    const soon = within(download).getAllByRole('button', { name: 'Segera hadir' });
    expect(soon).toHaveLength(2);
    for (const button of soon) expect(button).toBeDisabled();

    const [hero] = screen.getAllByRole('button', { name: /Coba via web/ });
    if (!hero) throw new Error('tombol coba tidak ada');
    await user.click(hero);
    await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding'));
    unmount();

    // Kunjungan berikutnya langsung ke aplikasi.
    const next = await renderApp('/', { session: null });
    await waitFor(() => expect(next.router.state.location.pathname).toBe('/onboarding'));
  });

  it('aplikasi Android tidak menampilkan landing', async () => {
    const { router } = await renderApp('/', { session: null, kind: 'android' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding'));
  });

  it('sudah masuk: landing tetap bisa dibuka dan tombolnya "Buka aplikasi"', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/welcome');
    expect(screen.queryByRole('link', { name: 'Masuk' })).not.toBeInTheDocument();
    const [open] = await screen.findAllByRole('button', { name: /Buka aplikasi/ });
    if (!open) throw new Error('tombol buka tidak ada');
    await user.click(open);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('downloadLinks', () => {
  it('memakai URL http(s) yang valid dan menolak yang kosong atau aneh', () => {
    expect(
      downloadLinks({
        VITE_DOWNLOAD_ANDROID_URL: ' https://example.com/app.apk ',
        VITE_DOWNLOAD_WINDOWS_URL: 'javascript:alert(1)',
      } as ImportMetaEnv),
    ).toEqual({ android: 'https://example.com/app.apk', windows: null });
    expect(downloadLinks({} as ImportMetaEnv)).toEqual({ android: null, windows: null });
  });
});
