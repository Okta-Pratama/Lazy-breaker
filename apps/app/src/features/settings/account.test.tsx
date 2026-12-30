import { createRepository } from '@lazy-breaker/db';
import { newId } from '@lazy-breaker/core';
import { createPlatform, type ExportFile } from '@lazy-breaker/platform';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

const board = (title: string) => ({
  title,
  description: null,
  color: null,
  position: 0,
  is_archived: false,
  space_id: TEST_SPACE,
});

describe('Ganti email', () => {
  it('memeriksa isiannya, lalu menyebut dua alamat yang harus dibuka', async () => {
    const user = userEvent.setup();
    const { auth } = await renderApp('/settings/account');
    const open = await screen.findByRole('button', { name: 'Email' });
    await user.click(open);
    const sheet = await screen.findByRole('dialog', { name: 'Ganti email' });
    const field = within(sheet).getByLabelText('Email baru');
    const send = within(sheet).getByRole('button', { name: 'Kirim tautan' });
    await user.click(send);
    expect(field).toHaveAccessibleDescription(/Masukkan email yang valid/);
    expect(field).toHaveFocus();
    await user.type(field, 'OKTA@test.local');
    await user.click(send);
    expect(field).toHaveAccessibleDescription('Ini email yang sedang kamu pakai.');
    expect(auth.calls.some((call) => call.startsWith('updateEmail'))).toBe(false);

    await user.clear(field);
    await user.type(field, 'baru@test.local');
    await user.click(send);
    const sent = await within(sheet).findByRole('status');
    expect(
      within(sent)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['okta@test.local', 'baru@test.local']);
    expect(auth.calls).toContain('updateEmail:baru@test.local');
    await user.click(within(sheet).getByRole('button', { name: 'Mengerti' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(open).toHaveFocus();
  });
});

describe('Ganti kata sandi', () => {
  const open = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByRole('button', { name: 'Kata sandi' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ganti kata sandi' });
    return {
      sheet,
      old: within(sheet).getByLabelText('Kata sandi sekarang'),
      next: within(sheet).getByLabelText('Kata sandi baru'),
      save: within(sheet).getByRole('button', { name: 'Ganti kata sandi' }),
    };
  };

  it('kesalahannya ditulis di isian yang salah, dan sandinya tidak tertinggal di layar', async () => {
    const user = userEvent.setup();
    const { auth } = await renderApp('/settings/account');
    auth.users.set('okta@test.local', { id: TEST_USER, password: 'sandi-lama-1', confirmed: true });
    const { old, next, save } = await open(user);

    await user.click(save);
    expect(old).toHaveAccessibleDescription(/Isi kata sandi yang sekarang\./);
    expect(next).toHaveAccessibleDescription(/Minimal 8 karakter\./);
    expect(old).toHaveFocus();

    await user.type(old, 'sandi-keliru');
    await user.type(next, 'sandi-baru-1');
    await user.click(save);
    await waitFor(() => expect(old).toHaveAccessibleDescription(/Kata sandi ini tidak cocok\./));
    expect(auth.calls.some((call) => call.startsWith('updatePassword'))).toBe(false);

    await user.clear(old);
    await user.type(old, 'sandi-lama-1');
    await user.clear(next);
    await user.type(next, 'sandi-lama-1');
    await user.click(save);
    expect(next).toHaveAccessibleDescription(/harus berbeda dari yang sekarang/);

    await user.clear(next);
    await user.type(next, 'sandi-baru-1');
    await user.click(save);
    expect(await screen.findByText('Kata sandi diganti')).toBeVisible();
    expect(auth.calls).toContain('updatePassword:12');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    const again = await open(user);
    expect(again.old).toHaveValue('');
    expect(again.next).toHaveValue('');
  });

  it('lupa kata sandi: tautannya dikirim ke email akun ini; tanpa internet disebut', async () => {
    const user = userEvent.setup();
    const { auth } = await renderApp('/settings/account');
    const { sheet, old, next, save } = await open(user);
    auth.networkDown = true;
    await user.type(old, 'sandi-lama-1');
    await user.type(next, 'sandi-baru-1');
    await user.click(save);
    expect(await within(sheet).findByRole('alert')).toHaveTextContent(/Periksa internet/);

    await user.click(within(sheet).getByRole('button', { name: 'Lupa kata sandi?' }));
    expect(await within(sheet).findByRole('status')).toHaveTextContent(
      'Tautan untuk membuat kata sandi baru sudah dikirim ke okta@test.local.',
    );
    expect(auth.calls).toContain('reset:okta@test.local');
  });
});

describe('Pengaturan › Akun & data', () => {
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
    // Nama berkasnya disebut, supaya bisa dicari lagi.
    expect(await screen.findByText(/^lazybreaker-data-\d{4}-\d{2}-\d{2}\.json$/)).toBeVisible();
    expect(screen.getByText('Tersimpan di folder unduhan:')).toBeVisible();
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
