import type { RowOf, SpaceRole } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createPlatform } from '@lazy-breaker/platform';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER, type RenderedApp } from '@/test/render-app';
import { NOTIFIED_KEY } from './components/SpaceNotifier';
import { useActiveSpaceStore } from './lib/active-space-store';

// Rute dimuat lazy; transform pertama di vitest bisa lebih dari 1 detik.
configure({ asyncUtilTimeout: 4000 });

const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const OTHER = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';
const TOKEN = 'ab'.repeat(24);

afterEach(() => {
  useActiveSpaceStore.setState({ activeSpaceId: null });
});

function spaceRow(): RowOf<'spaces'> {
  return {
    id: TEAM,
    user_id: OTHER,
    kind: 'team',
    name: 'Tim Skripsi',
    color: '#2563eb',
    settings: {},
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  };
}

function memberRow(userId: string, role: SpaceRole, n: number): RowOf<'space_members'> {
  return {
    id: `0193a000-0000-7000-8000-00000000000${String(n)}`,
    user_id: userId,
    space_id: TEAM,
    role,
    consented_at: TS,
    joined_at: TS,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  };
}

async function seedTeam(db: LazyBreakerDb, myRole: SpaceRole) {
  await db.rows('spaces').put(spaceRow());
  await db
    .rows('space_members')
    .bulkPut([
      memberRow(OTHER, myRole === 'owner' ? 'editor' : 'owner', 1),
      memberRow(TEST_USER, myRole, 2),
    ]);
}

const profiles = (app: Pick<RenderedApp, 'spaces'>) =>
  app.spaces.profiles.set(TEAM, [
    { userId: TEST_USER, displayName: 'Okta', avatarPath: null },
    { userId: OTHER, displayName: 'Rina', avatarPath: null },
  ]);

describe('halaman ruang tim', () => {
  it('owner melihat anggota bernama, mengubah peran, dan membuat tautan undangan', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/spaces');
    profiles(app);
    await seedTeam(app.db, 'owner');
    await app.router.navigate(`/spaces/${TEAM}`);

    expect(await screen.findByRole('heading', { level: 1, name: 'Tim Skripsi' })).toBeVisible();
    const members = screen.getByRole('region', { name: 'Anggota' });
    expect(await within(members).findByText('Rina')).toBeVisible();
    expect(within(members).getByText('Kamu')).toBeVisible();

    await user.selectOptions(within(members).getByLabelText('Peran Rina'), 'admin');
    await waitFor(async () => {
      expect((await app.db.rows('space_members').get(memberRow(OTHER, 'editor', 1).id))?.role).toBe(
        'admin',
      );
    });

    const invite = screen.getByRole('region', { name: 'Undang anggota' });
    await user.selectOptions(within(invite).getByLabelText('Peran'), 'viewer');
    await user.click(within(invite).getByRole('button', { name: 'Buat undangan' }));
    const link = await within(invite).findByLabelText('Tautan undangan');
    expect((link as HTMLInputElement).value).toMatch(/\/invite\/[0-9a-f]{48}$/);
    expect(app.spaces.calls.find((c) => c.method === 'createInvite')?.args[0]).toMatchObject({
      spaceId: TEAM,
      role: 'viewer',
      email: null,
    });
  });

  it('pembaca tidak melihat undangan & pengaturan, dan bisa keluar dari ruang', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/spaces');
    profiles(app);
    await seedTeam(app.db, 'viewer');
    await app.router.navigate(`/spaces/${TEAM}`);

    await screen.findByRole('heading', { level: 1, name: 'Tim Skripsi' });
    expect(screen.queryByRole('region', { name: 'Undang anggota' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Pengaturan ruang' })).toBeNull();
    expect(screen.queryByLabelText('Peran Rina')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Keluar dari ruang' }));
    await user.click(await screen.findByRole('button', { name: 'Ya, lanjutkan' }));
    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe('/spaces');
    });
    expect(app.spaces.calls.some((c) => c.method === 'leaveSpace')).toBe(true);
  });

  it('ruang yang tidak bisa dibuka menampilkan pesan, bukan halaman kosong', async () => {
    await renderApp(`/spaces/${TEAM}`);
    expect(
      await screen.findByText('Ruang tidak ditemukan atau kamu bukan anggotanya lagi.'),
    ).toBeVisible();
  });
});

describe('menerima undangan', () => {
  it('tombol Bergabung aktif setelah persetujuan, lalu membuka ruangnya', async () => {
    const user = userEvent.setup();
    const app = await renderApp(`/invite/${TOKEN}`, {
      setupSpaces: (spaces) => {
        spaces.previews.set(TOKEN, {
          invite_id: '0193a000-0000-7000-8000-0000000000ff',
          space_id: TEAM,
          space_name: 'Tim Skripsi',
          space_color: null,
          role: 'editor',
          inviter_name: 'Rina',
          status: 'valid',
          expires_at: '2030-01-08T00:00:00.000Z',
        });
      },
    });
    profiles(app);
    // Server menambahkan baris anggota saat undangan diterima; sync menariknya.
    app.spaces.onJoin = () => {
      app.gateway.serverWrite('spaces', spaceRow());
      app.gateway.serverWrite('space_members', memberRow(OTHER, 'owner', 1));
      app.gateway.serverWrite('space_members', memberRow(TEST_USER, 'editor', 2));
    };

    expect(
      await screen.findByText('Rina mengundangmu ke Tim Skripsi sebagai Editor.'),
    ).toBeVisible();
    const join = screen.getByRole('button', { name: 'Bergabung' });
    expect(join).toBeDisabled();
    await user.click(screen.getByLabelText('Saya mengerti dan setuju'));
    await user.click(join);

    expect(await screen.findByRole('heading', { level: 1, name: 'Tim Skripsi' })).toBeVisible();
    expect(app.router.state.location.pathname).toBe(`/spaces/${TEAM}`);
    expect(useActiveSpaceStore.getState().activeSpaceId).toBe(TEAM);
  });

  it('undangan kedaluwarsa menjelaskan alasannya', async () => {
    await renderApp(`/invite/${TOKEN}`, {
      setupSpaces: (spaces) => {
        spaces.previews.set(TOKEN, {
          invite_id: '0193a000-0000-7000-8000-0000000000ff',
          space_id: TEAM,
          space_name: 'Tim Skripsi',
          space_color: null,
          role: 'editor',
          inviter_name: 'Rina',
          status: 'expired',
          expires_at: '2026-01-08T00:00:00.000Z',
        });
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('sudah kedaluwarsa');
  });

  it('belum masuk: token disimpan lalu dibuka lagi setelah masuk', async () => {
    await renderApp(`/invite/${TOKEN}`, { session: null });
    expect(await screen.findByRole('link', { name: 'Masuk / daftar' })).toBeVisible();
    expect(localStorage.getItem('lb-pending-invite')).toBe(TOKEN);

    // Sesi berikutnya sudah masuk: halaman utama mengarahkan kembali ke undangan.
    const app = await renderApp('/');
    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe(`/invite/${TOKEN}`);
    });
    expect(localStorage.getItem('lb-pending-invite')).toBeNull();
  });
});

describe('pemilih ruang', () => {
  function board(id: string, spaceId: string, title: string): RowOf<'boards'> {
    return {
      id,
      user_id: TEST_USER,
      space_id: spaceId,
      title,
      description: null,
      color: null,
      position: 0,
      is_archived: false,
      created_at: TS,
      updated_at: TS,
      deleted_at: null,
    };
  }

  it('board mengikuti ruang aktif; Pembaca tidak bisa membuat board', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/spaces');
    await seedTeam(app.db, 'viewer');
    await app.db
      .rows('boards')
      .bulkPut([
        board('0193a000-0000-7000-8000-0000000000b1', TEST_SPACE, 'Papan Pribadi'),
        board('0193a000-0000-7000-8000-0000000000b2', TEAM, 'Papan Tim'),
      ]);
    await app.router.navigate('/focus?view=boards');

    expect(await screen.findByText('Papan Pribadi')).toBeVisible();
    expect(screen.queryByText('Papan Tim')).toBeNull();
    expect(screen.getByRole('button', { name: 'Papan tugas baru' })).toBeVisible();

    await user.click(await screen.findByRole('button', { name: /^Ruang aktif:/ }));
    await user.click(await screen.findByRole('button', { name: /Tim Skripsi/ }));

    expect(await screen.findByText('Papan Tim')).toBeVisible();
    expect(screen.queryByText('Papan Pribadi')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Papan tugas baru' })).toBeNull();
    expect(screen.getByRole('note')).toHaveTextContent('Kamu Pembaca di ruang ini');
  });
});

describe('notifikasi ruang tim', () => {
  it('kartu yang ditugaskan kepadaku memunculkan notifikasi, aksiku sendiri tidak', async () => {
    const platform = createPlatform('web');
    const showNow = vi.fn().mockResolvedValue(undefined);
    Object.assign(platform.notifications, {
      checkPermission: vi.fn().mockResolvedValue('granted'),
      showNow,
    });
    const app = await renderApp('/', { platform });
    await seedTeam(app.db, 'editor');
    await app.db.kv.put({
      key: 'spaces.profiles.' + TEAM,
      value: [{ userId: OTHER, displayName: 'Rina', avatarPath: null }],
    });
    await app.db.kv.put({ key: NOTIFIED_KEY, value: '2026-12-01T00:00:00.000Z' });
    const activity = (n: number, actor: string): RowOf<'space_activity'> => ({
      id: `0193a000-0000-7000-8000-0000000000c${String(n)}`,
      space_id: TEAM,
      user_id: actor,
      kind: 'card_assigned',
      ref_table: 'cards',
      ref_id: '0193a000-0000-7000-8000-0000000000d1',
      payload: { title: 'Bab 2', board_id: 'b1', assignee_id: TEST_USER },
      created_at: '2026-12-02T00:00:00.000Z',
      updated_at: '2026-12-02T00:00:00.000Z',
    });
    app.gateway.serverWrite('space_activity', activity(1, OTHER));
    app.gateway.serverWrite('space_activity', activity(2, TEST_USER));
    app.gateway.serverWrite('spaces', spaceRow());
    app.gateway.serverWrite('space_members', memberRow(TEST_USER, 'editor', 2));

    await waitFor(() => {
      expect(showNow).toHaveBeenCalledTimes(1);
    });
    expect(showNow.mock.calls[0]?.[0]).toMatchObject({
      channel: 'ruang',
      title: 'Tim Skripsi',
      body: 'Rina menugaskan "Bab 2" kepadamu',
      data: { kind: 'space', spaceId: TEAM, boardId: 'b1' },
    });
  });
});

describe('riwayat ruang', () => {
  it('riwayat ruang tampil sebagai kalimat', async () => {
    const app = await renderApp('/spaces');
    profiles(app);
    await seedTeam(app.db, 'owner');
    await app.db.rows('space_activity').put({
      id: '0193a000-0000-7000-8000-0000000000e1',
      space_id: TEAM,
      user_id: OTHER,
      kind: 'member_role_changed',
      ref_table: 'space_members',
      ref_id: TEST_USER,
      payload: { from: 'editor', to: 'admin' },
      created_at: TS,
      updated_at: TS,
    });
    await app.router.navigate(`/spaces/${TEAM}`);
    const history = await screen.findByRole('region', { name: 'Riwayat' });
    expect(
      await within(history).findByText('Rina mengubah peran Kamu dari Editor menjadi Admin'),
    ).toBeVisible();
  });
});
