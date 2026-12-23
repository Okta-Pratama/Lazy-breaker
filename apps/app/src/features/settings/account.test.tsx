import { createRepository } from '@lazy-breaker/db';
import { newId } from '@lazy-breaker/core';
import { createPlatform, type ExportFile } from '@lazy-breaker/platform';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

// jsdom tidak punya createImageBitmap/canvas; pengecilan foto diuji di browser.
vi.mock('./lib/resize-photo', () => ({ resizePhoto: (file: Blob) => Promise.resolve(file) }));

const board = (title: string) => ({
  title,
  description: null,
  color: null,
  position: 0,
  is_archived: false,
  space_id: TEST_SPACE,
});

describe('Pengaturan › Akun', () => {
  it('mengubah nama dan foto profil', async () => {
    const user = userEvent.setup();
    const { db, avatars } = await renderApp('/settings/account');
    const name = await screen.findByLabelText('Nama panggilan');
    expect(name).toHaveValue('Okta');
    await user.clear(name);
    await user.type(name, 'Tama');
    await user.click(screen.getByRole('button', { name: 'Simpan nama' }));
    expect(await screen.findByText('Nama disimpan.')).toBeInTheDocument();
    expect((await db.rows('profiles').get(TEST_USER))?.display_name).toBe('Tama');

    const photo = new File(['foto'], 'saya.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('Pilih foto profil'), photo);
    expect(await screen.findByText('Foto disimpan.')).toBeInTheDocument();
    const first = (await db.rows('profiles').get(TEST_USER))?.avatar_path ?? '';
    expect(avatars.files.has(first)).toBe(true);

    await user.click(await screen.findByRole('button', { name: 'Hapus foto' }));
    expect(await screen.findByText('Foto dihapus.')).toBeInTheDocument();
    expect((await db.rows('profiles').get(TEST_USER))?.avatar_path).toBeNull();
    expect(avatars.files.size).toBe(0);
  });

  it('ganti kata sandi memeriksa kata sandi sekarang; ganti email mengirim tautan', async () => {
    const user = userEvent.setup();
    const { auth } = await renderApp('/settings/account');
    const signIn = vi
      .spyOn(auth, 'signIn')
      .mockResolvedValueOnce({ ok: false, reason: 'invalid_credentials' })
      .mockResolvedValue({ ok: true });
    const update = vi.spyOn(auth, 'updatePassword').mockResolvedValue({ ok: true });
    await user.type(await screen.findByLabelText('Kata sandi sekarang'), 'sandi-lama-1');
    await user.type(screen.getByLabelText('Kata sandi baru'), 'sandi-baru-1');
    await user.click(screen.getByRole('button', { name: 'Ganti kata sandi' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(update).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Ganti kata sandi' }));
    expect(await screen.findByText('Kata sandi diganti.')).toBeInTheDocument();
    expect(signIn).toHaveBeenLastCalledWith('okta@test.local', 'sandi-lama-1');
    expect(update).toHaveBeenCalledWith('sandi-baru-1');

    const email = screen.getByLabelText('Email');
    await user.clear(email);
    await user.type(email, 'baru@test.local');
    await user.click(screen.getByRole('button', { name: 'Ganti email' }));
    expect(await screen.findByText(/Tautan konfirmasi sudah dikirim/)).toBeInTheDocument();
    expect(auth.calls).toContain('updateEmail:baru@test.local');
  });

  it('unduh data: hanya baris milik sendiri yang belum dihapus', async () => {
    const user = userEvent.setup();
    const saved: ExportFile[] = [];
    const platform = {
      ...createPlatform('web'),
      fileExport: {
        save: (file: ExportFile) => {
          saved.push(file);
          return Promise.resolve('saved' as const);
        },
      },
    };
    const { db } = await renderApp('/settings/account', { platform });
    const mine = createRepository(db, 'boards', { now: Date.now, newId, userId: () => TEST_USER });
    await mine.create(board('Papanku'));
    await mine.softDelete((await mine.create(board('Sudah dihapus'))).id);
    const other = '22222222-2222-4222-8222-222222222222';
    await createRepository(db, 'boards', { now: Date.now, newId, userId: () => other }).create(
      board('Milik anggota lain'),
    );

    await user.click(await screen.findByRole('button', { name: 'Unduh data' }));
    expect(await screen.findByText('Data siap.')).toBeInTheDocument();
    const text = await saved[0]?.data.text();
    expect(text).toContain('Papanku');
    expect(text).not.toContain('Sudah dihapus');
    expect(text).not.toContain('Milik anggota lain');
  });
});

describe('Pengaturan › Bantuan', () => {
  it('menampilkan versi dan tautan lapor tanpa data akun', async () => {
    await renderApp('/settings/help');
    expect(await screen.findByText(/Lazybreaker versi \d+\.\d+\.\d+/)).toBeInTheDocument();
    const href = screen.getByRole('link', { name: 'Tulis di GitHub' }).getAttribute('href') ?? '';
    expect(href).toContain('/issues/new');
    expect(href).not.toContain('okta%40test.local');
    await waitFor(() => expect(screen.getByText('Mulai dari mana?')).toBeInTheDocument());
  });
});
