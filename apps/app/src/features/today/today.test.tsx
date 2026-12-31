import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

describe('Hari Ini untuk pengguna baru (About #154)', () => {
  it('menyapa dengan nama; "Mulai dari sini" hanya memuat langkah yang tersisa, dari data', async () => {
    const app = await renderApp('/');
    expect(await screen.findByText(/^Selamat (pagi|siang|sore|malam), Okta$/)).toBeVisible();

    const guide = await screen.findByRole('region', { name: 'Mulai dari sini' });
    expect(within(guide).getByText(/^Pilih satu dulu/)).toBeVisible();
    expect(within(guide).getByRole('link', { name: /Buat jadwal pertama/ })).toHaveAttribute(
      'href',
      '/schedule/new',
    );

    expect(within(guide).getByRole('link', { name: /Tampilkan waktu sholat/ })).toBeVisible();
    // Belum memakai apa pun: panduannya sendirian, tanpa bagian yang kosong.
    expect(screen.queryByRole('region', { name: /^Sekarang|^Tugas$|^Ringkasan$/ })).toBeNull();

    const settings = await app.db.rows('user_settings').get(TEST_USER);
    if (!settings) throw new Error('settings belum ada');
    await app.db.rows('user_settings').put({ ...settings, finance: { enabled: true } });
    // Sesudah langkah pertama, alur harinya tampil dan panduannya tinggal sisanya.
    expect(await screen.findByText('1 dari 3 selesai')).toBeVisible();
    const after = screen.getByRole('region', { name: 'Mulai dari sini' });
    expect(within(after).getAllByRole('link')).toHaveLength(2);
    expect(within(after).queryByText('Atur keuangan')).toBeNull();
    const now = await screen.findByRole('region', { name: /^Sekarang/ });
    expect(now.compareDocumentPosition(after)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('bisa ditutup dan tetap tertutup', async () => {
    const app = await renderApp('/');
    const guide = await screen.findByRole('region', { name: 'Mulai dari sini' });
    await userEvent.click(
      within(guide).getByRole('button', { name: 'Tutup panduan Mulai dari sini' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Mulai dari sini' })).not.toBeInTheDocument(),
    );
    const settings = await app.db.rows('user_settings').get(TEST_USER);
    expect(settings?.ui).toMatchObject({ gettingStartedDismissed: true });
  });

  it('nama panjang disapa dengan panggilannya saja', async () => {
    const { db } = await renderApp('/');
    const profile = await db.rows('profiles').get(TEST_USER);
    if (!profile) throw new Error('profil belum ada');
    await db.rows('profiles').put({ ...profile, display_name: 'Sari Wulandari Kusumaningtyas' });
    expect(await screen.findByText(/^Selamat (pagi|siang|sore|malam), Sari$/)).toBeVisible();
  });

  it('tab peramban menyebut nama halamannya, dan "Lewati ke isi" memindah fokus', async () => {
    const { router } = await renderApp('/');
    await screen.findByRole('region', { name: 'Mulai dari sini' });
    expect(document.title).toBe('Hari Ini · Lazybreaker');
    await userEvent.tab();
    const skip = screen.getByRole('link', { name: 'Lewati ke isi' });
    expect(skip).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    await router.navigate('/finance');
    await waitFor(() => expect(document.title).toBe('Keuangan · Lazybreaker'));
  });
});
