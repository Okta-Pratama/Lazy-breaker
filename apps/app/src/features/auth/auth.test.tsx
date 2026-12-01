import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppRoot } from '@/app/AppRoot';
import { renderApp, TEST_USER } from '@/test/render-app';

describe('gerbang auth', () => {
  it('tanpa sesi, membuka / diarahkan ke halaman selamat datang', async () => {
    const { router } = await renderApp('/', { session: null });
    await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding'));
    expect(await screen.findByRole('link', { name: 'Masuk' })).toHaveAttribute(
      'href',
      '/auth/sign-in',
    );
  });

  it('sudah masuk tetapi belum onboarding → diarahkan ke langkah zona waktu', async () => {
    const { router } = await renderApp('/', { onboarded: false });
    await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/timezone'));
  });

  it('sudah masuk dan selesai onboarding → Hari Ini tampil', async () => {
    await renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Hari Ini' })).toBeInTheDocument();
  });

  it('secret key di env → layar petunjuk yang menyebut kunci rahasia', () => {
    render(<AppRoot services={null} configError="secret_key" />);
    expect(screen.getByRole('heading', { name: 'Server belum dikonfigurasi' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/kunci rahasia/i);
  });

  it('env Supabase kosong → layar petunjuk, bukan layar putih', () => {
    render(<AppRoot services={null} />);
    expect(screen.getByRole('heading', { name: 'Server belum dikonfigurasi' })).toBeInTheDocument();
    expect(screen.getByText(/apps\/app\/\.env\.local/)).toBeInTheDocument();
  });
});

describe('halaman masuk', () => {
  it('sandi terlalu pendek baru ditandai setelah kolom ditinggalkan (blur)', async () => {
    await renderApp('/auth/sign-in', { session: null });
    const password = await screen.findByLabelText('Kata sandi');
    await userEvent.type(password, 'abc');
    expect(screen.queryByText('Minimal 8 karakter.')).not.toBeInTheDocument();
    await userEvent.tab();
    expect(await screen.findByText('Minimal 8 karakter.')).toBeInTheDocument();
  });

  it('email/sandi salah menampilkan pesan ramah', async () => {
    const { auth } = await renderApp('/auth/sign-in', { session: null });
    auth.users.set('okta@test.local', { id: TEST_USER, password: 'benar-sekali', confirmed: true });
    await userEvent.type(await screen.findByLabelText('Email'), 'okta@test.local');
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'salah-total');
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email atau kata sandi tidak cocok. Coba lagi.',
    );
  });

  it('berhasil masuk → kembali ke beranda', async () => {
    const { auth, router } = await renderApp('/auth/sign-in', { session: null });
    auth.users.set('okta@test.local', { id: TEST_USER, password: 'benar-sekali', confirmed: true });
    await userEvent.type(await screen.findByLabelText('Email'), 'okta@test.local');
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'benar-sekali');
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }));
    await waitFor(() => expect(router.state.location.pathname).not.toBe('/auth/sign-in'));
  });
});

describe('daftar dan lupa sandi', () => {
  it('daftar berhasil meminta konfirmasi email', async () => {
    const { auth } = await renderApp('/auth/sign-up', { session: null });
    await userEvent.type(await screen.findByLabelText('Nama panggilan'), 'Okta');
    await userEvent.type(screen.getByLabelText('Email'), 'baru@test.local');
    await userEvent.type(screen.getByLabelText('Kata sandi'), 'sandi-kuat-123');
    await userEvent.click(screen.getByRole('button', { name: 'Buat akun' }));
    expect(await screen.findByRole('heading', { name: 'Cek email kamu' })).toBeInTheDocument();
    expect(auth.calls).toContain('signUp:baru@test.local:Okta');
  });

  it('lupa sandi mengirim tautan dan memberi kabar tanpa membocorkan apakah email terdaftar', async () => {
    const { auth } = await renderApp('/auth/forgot', { session: null });
    await userEvent.type(await screen.findByLabelText('Email'), 'siapa@test.local');
    await userEvent.click(screen.getByRole('button', { name: 'Kirim tautan reset' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Jika email itu terdaftar, tautan reset sudah dikirim.',
    );
    expect(auth.calls).toContain('reset:siapa@test.local');
  });
});

describe('keluar', () => {
  it('menghapus seluruh data lokal termasuk antrean, lalu membatalkan notifikasi', async () => {
    const { db, platform, auth, router, gateway } = await renderApp('/settings');
    const cancelAll = vi.spyOn(platform.notifications, 'cancelAll');
    // Offline dengan perubahan yang belum terkirim (baris perangkat dari registrasi).
    gateway.setOnline(false);
    await screen.findByRole('heading', { level: 1, name: 'Pengaturan' });
    await waitFor(async () => expect(await db.outbox.count()).toBeGreaterThan(0));

    await userEvent.click(await screen.findByRole('button', { name: 'Keluar' }));
    // Ada perubahan belum terkirim → konfirmasi bernama dulu.
    await userEvent.click(
      await screen.findByRole('button', { name: 'Keluar dan hapus data perangkat' }),
    );

    await waitFor(() => expect(auth.calls).toContain('signOut'));
    await waitFor(() => expect(cancelAll).toHaveBeenCalled());
    expect(await db.rows('profiles').count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding'));
  });
});
