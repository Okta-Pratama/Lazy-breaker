import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppRoot } from '@/app/AppRoot';
import { renderApp, TEST_USER } from '@/test/render-app';

describe('gerbang auth', () => {
  it('aplikasi tanpa sesi: membuka / diarahkan ke halaman selamat datang', async () => {
    // Di web tujuannya landing (dites di features/landing).
    const { router } = await renderApp('/', { session: null, kind: 'android' });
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
    expect(await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ })).toBeInTheDocument();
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
    // Server membatasi kiriman beruntun: tombol kirim ulang menunggu dulu.
    expect(screen.getByRole('button', { name: /Kirim ulang dalam/ })).toBeDisabled();

    // Alamat salah → kembali ke formulir dengan isian yang sama.
    await userEvent.click(screen.getByRole('button', { name: 'Email salah? Perbaiki' }));
    expect(await screen.findByLabelText('Email')).toHaveValue('baru@test.local');
  });

  it('kata sandi bisa dilihat dan disembunyikan', async () => {
    await renderApp('/auth/sign-in', { session: null });
    const password = await screen.findByLabelText('Kata sandi');
    expect(password).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Lihat sandi' }));
    expect(password).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Sembunyikan sandi' }));
    expect(password).toHaveAttribute('type', 'password');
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
  const ask = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Keluar' }));
    return screen.findByRole('alertdialog', { name: 'Keluar dari perangkat ini?' });
  };

  it('menghapus seluruh data lokal termasuk antrean, lalu membatalkan notifikasi', async () => {
    const { db, platform, auth, router, gateway } = await renderApp('/settings/account');
    const cancelAll = vi.spyOn(platform.notifications, 'cancelAll');
    // Offline dengan perubahan yang belum terkirim (baris perangkat dari registrasi).
    gateway.setOnline(false);
    await waitFor(async () => expect(await db.outbox.count()).toBeGreaterThan(0));

    const dialog = await ask();
    expect(dialog).toHaveTextContent(/perubahan belum terkirim ke akunmu dan akan hilang/);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tetap keluar' }));

    await waitFor(() => expect(auth.calls).toContain('signOut'));
    await waitFor(() => expect(cancelAll).toHaveBeenCalled());
    expect(await db.rows('profiles').count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
  });

  it('semua sudah tersimpan: tetap ditanya, dan Batal tidak mengeluarkan', async () => {
    const { auth, db } = await renderApp('/settings/account');
    await waitFor(async () => expect(await db.outbox.count()).toBe(0));
    const dialog = await ask();
    // Baris perangkat bisa baru masuk antrean saat ditekan; tulisannya ikut begitu terkirim.
    await waitFor(() => expect(dialog).toHaveTextContent('Semuanya tetap ada di akunmu'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(auth.calls).not.toContain('signOut');
    expect(screen.getByRole('button', { name: 'Keluar' })).toHaveFocus();
  });

  it('yang ditolak server ikut diperingatkan, dan diarahkan ke Akun & data (bukan ke internet)', async () => {
    const { db } = await renderApp('/settings/account');
    await waitFor(async () => expect(await db.outbox.count()).toBe(0));
    await db.outbox_dead.add({
      table: 'boards',
      rowId: crypto.randomUUID(),
      payload: {},
      code: '42501',
      message: 'row-level security',
      failedAt: '2026-12-22T00:00:00.000Z',
    });
    const dialog = await ask();
    await waitFor(() =>
      expect(dialog).toHaveTextContent(
        '1 perubahan perlu diperiksa dan akan hilang kalau kamu keluar sekarang. Lihat dulu di Akun & data',
      ),
    );
  });
});

describe('profil belum tersinkron', () => {
  it('langkah onboarding menunggu profil, offline → minta internet sekali (bukan error)', async () => {
    const { db, gateway } = await renderApp('/onboarding/timezone', { onboarded: false });
    gateway.setOnline(false);
    await db.rows('profiles').clear();

    expect(
      await screen.findByRole('heading', { name: 'Butuh internet sekali untuk memulai' }),
    ).toBeVisible();
  });
});

describe('akun lain masuk tanpa Keluar', () => {
  const OTHER_USER = '22222222-2222-4222-8222-222222222222';

  it('data akun lama dihapus sebelum tampil untuk akun berikutnya', async () => {
    const { db, auth, gateway, platform } = await renderApp('/books');
    // Offline agar sync akun berikutnya tidak menarik apa pun dari server palsu.
    gateway.setOnline(false);
    // Tunggu bacaan pertama selesai: tulisan yang datang tepat di tengahnya kadang terlewat dari layar.
    await screen.findByText(/^Belum ada bacaan/, undefined, { timeout: 4_000 });
    await db.rows('books').put({
      id: crypto.randomUUID(),
      user_id: TEST_USER,
      title: 'Buku Rahasia A',
      author: null,
      language: 'id',
      format: 'pdf',
      source: 'catalog',
      catalog_id: '0193a3b0-0000-7000-8000-0000000000c1',
      file_path: 'catalog/0193a3b0-0000-7000-8000-0000000000c1.pdf',
      cover_path: null,
      file_size_bytes: 2048,
      total_pages: 10,
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
      deleted_at: null,
    });
    // Judul tampil di sampul dan di kartu.
    expect(await screen.findAllByText('Buku Rahasia A')).not.toHaveLength(0);
    const clearFiles = vi.spyOn(platform.bookFiles, 'clear');

    // Sesi A berakhir tanpa "Keluar" (mis. akun dihapus atau token dicabut), lalu B masuk.
    auth.setSession(null);
    auth.setSession({ userId: OTHER_USER, email: 'b@test.local' });

    await waitFor(async () => expect(await db.rows('books').count()).toBe(0));
    expect(await db.rows('profiles').get(TEST_USER)).toBeUndefined();
    expect(clearFiles).toHaveBeenCalled();
    expect(screen.queryByText('Buku Rahasia A')).not.toBeInTheDocument();
  });

  it('akun yang sama masuk lagi: data lokalnya tetap', async () => {
    const { db, auth, gateway } = await renderApp('/');
    gateway.setOnline(false);
    await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ });

    auth.setSession(null);
    auth.setSession({ userId: TEST_USER, email: 'okta@test.local' });

    expect(await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ })).toBeInTheDocument();
    expect(await db.rows('profiles').get(TEST_USER)).toBeDefined();
  });
});
