import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render-app';
import { downloadLinks } from '@/shared/downloads';

describe('landing page web', () => {
  it('web tanpa sesi → landing; "Coba gratis" membuka daftar akun, landing tetap pintu masuk', async () => {
    const user = userEvent.setup();
    const { router, unmount } = await renderApp('/', { session: null });
    await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Lebih mudah fokus, lebih sulit menunda.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Hari ini masih tersisa/, { ignore: '.sr-only' })).toBeInTheDocument();
    // Semua modul punya perhentian di garis hari, termasuk yang dulu tidak disebut (T80).
    for (const name of [/Bagi uangmu ke beberapa/, /Semua tugas tim/, /AI Coach membaca/]) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    // Jam di dalam kalimat benar-benar terisi.
    expect(screen.getByText(/Kuliah mulai 08.00.*bersiap dari 07.00/)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('{{');
    // Yang belum bisa dipakai di web disebut terus terang di tempatnya.
    expect(screen.getAllByText('Segera di Android')).toHaveLength(2);
    expect(screen.getByText('Segera di Android dan Windows')).toBeInTheDocument();
    // Tanpa tautan unduhan, tombol unduh menunggu ("Segera hadir").
    const download = screen
      .getByRole('heading', { name: 'Pakai di perangkat mana pun' })
      .closest('section');
    if (!download) throw new Error('bagian unduh tidak ada');
    const soon = within(download).getAllByRole('button', { name: 'Segera hadir' });
    expect(soon).toHaveLength(2);
    for (const button of soon) expect(button).toBeDisabled();

    const [hero] = screen.getAllByRole('button', { name: /Coba gratis/ });
    if (!hero) throw new Error('tombol coba tidak ada');
    await user.click(hero);
    await waitFor(() => expect(router.state.location.pathname).toBe('/auth/sign-up'));
    unmount();

    // Kunjungan berikutnya tetap ke landing, bukan layar selamat datang ala HP.
    const next = await renderApp('/', { session: null });
    await waitFor(() => expect(next.router.state.location.pathname).toBe('/welcome'));
    next.unmount();

    // Membuka /onboarding langsung di web juga dikembalikan ke landing.
    const direct = await renderApp('/onboarding', { session: null });
    await waitFor(() => expect(direct.router.state.location.pathname).toBe('/welcome'));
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
