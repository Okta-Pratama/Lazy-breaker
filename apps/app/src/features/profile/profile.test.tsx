import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

// jsdom tidak punya createImageBitmap/canvas; pengecilan foto diuji di browser.
vi.mock('./lib/resize-photo', () => ({ resizePhoto: (file: Blob) => Promise.resolve(file) }));

const TS = '2026-12-01T00:00:00.000Z';
const MATE = '22222222-2222-4222-8222-222222222222';
const TEAM = '44444444-4444-4444-8444-444444444444';

type App = Awaited<ReturnType<typeof renderApp>>;

async function seedTeam({ db }: App) {
  const base = { created_at: TS, updated_at: TS, deleted_at: null };
  await db.rows('spaces').put({
    ...base,
    id: TEAM,
    user_id: TEST_USER,
    kind: 'team',
    name: 'Tim Akhir',
    color: null,
    settings: {},
  });
  for (const [id, user_id, role] of [
    ['55555555-5555-4555-8555-555555555551', TEST_USER, 'owner'],
    ['55555555-5555-4555-8555-555555555552', MATE, 'editor'],
  ] as const) {
    await db
      .rows('space_members')
      .put({ ...base, id, user_id, space_id: TEAM, role, consented_at: null, joined_at: TS });
  }
}

const mate = {
  userId: MATE,
  displayName: 'Nadia Putri',
  avatarPath: null,
  headline: 'Desainer',
  bio: 'Suka merapikan.',
  cover: 'sky' as const,
};

describe('Profil saya', () => {
  it('mengubah sampul, nama, kesibukan, tentang, dan izin angka', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/profile');
    expect(await screen.findByRole('heading', { level: 1, name: 'Okta' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Ubah profil' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ubah profil' });
    const name = within(sheet).getByLabelText('Nama');
    await user.clear(name);
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    expect(name).toHaveAccessibleDescription();
    await user.type(name, 'Tama');
    await user.click(within(sheet).getByRole('radio', { name: 'Balon udara di pagi hari' }));
    await user.type(within(sheet).getByLabelText('Kesibukan'), 'Mahasiswa');
    await user.type(within(sheet).getByLabelText('Tentang'), 'Halo semua');
    const share = within(sheet).getByRole('switch', { name: 'Tampilkan angka ke tim' });
    expect(share).not.toBeChecked();
    await user.click(share);
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Tama' })).toBeVisible();
    expect(screen.getByText('Halo semua')).toBeVisible();
    expect(await db.rows('profiles').get(TEST_USER)).toMatchObject({
      display_name: 'Tama',
      cover: 'sky',
      headline: 'Mahasiswa',
      bio: 'Halo semua',
      show_stats: true,
    });
  });

  it('mengganti dan menghapus foto', async () => {
    const user = userEvent.setup();
    const { db, avatars } = await renderApp('/profile');
    await user.click(await screen.findByRole('button', { name: 'Ubah profil' }));
    const photo = new File(['foto'], 'saya.jpg', { type: 'image/jpeg' });
    await user.upload(await screen.findByLabelText('Pilih foto profil'), photo);
    expect(await screen.findByText('Foto disimpan.')).toBeInTheDocument();
    const path = (await db.rows('profiles').get(TEST_USER))?.avatar_path ?? '';
    expect(avatars.files.has(path)).toBe(true);

    await user.click(await screen.findByRole('button', { name: 'Hapus foto' }));
    expect(await screen.findByText('Foto dihapus.')).toBeInTheDocument();
    expect((await db.rows('profiles').get(TEST_USER))?.avatar_path).toBeNull();
    expect(avatars.files.size).toBe(0);
  });

  it('menampilkan tim yang diikuti', async () => {
    const app = await renderApp('/profile');
    await seedTeam(app);
    // Tim yang sama juga ada di sidebar.
    const page = within(await screen.findByRole('main'));
    const link = await page.findByRole('link', { name: /Tim Akhir/ });
    expect(link).toHaveAttribute('href', `/spaces/${TEAM}`);
    await waitFor(() => expect(link.closest('li')).toHaveTextContent('Pemilik, 2 anggota'));
  });
});

describe('Profil teman setim', () => {
  it('menampilkan yang dibagikan, dan angka hanya bila dibuka pemiliknya', async () => {
    const app = await renderApp(`/spaces/${TEAM}/members/${MATE}`, {
      setupSpaces: (spaces) =>
        spaces.profileDetails.set(`${TEAM}/${MATE}`, { ...mate, numbers: null }),
    });
    await seedTeam(app);
    expect(await screen.findByRole('heading', { level: 1, name: 'Nadia Putri' })).toBeVisible();
    expect(screen.getByText('Desainer')).toBeVisible();
    expect(screen.getByText(/Kamu hanya melihat hal yang memang dibagikan/)).toBeVisible();
    expect(screen.queryByText('fokus bulan ini')).not.toBeInTheDocument();
  });

  it('menampilkan angkanya bila dibagikan', async () => {
    const numbers = { focusSeconds: 5400, tasksDone: 3, booksWritten: 4 };
    const app = await renderApp(`/spaces/${TEAM}/members/${MATE}`, {
      setupSpaces: (spaces) => spaces.profileDetails.set(`${TEAM}/${MATE}`, { ...mate, numbers }),
    });
    await seedTeam(app);
    expect(await screen.findByText('3 tugas')).toBeVisible();
  });
});
