import type { RowOf, SpaceInviteRow, SpaceRole } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createPlatform } from '@lazy-breaker/platform';
import { describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER, type RenderedApp } from '@/test/render-app';
import { NOTIFIED_KEY } from './components/SpaceNotifier';

const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const OTHER = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';
const TOKEN = 'ab'.repeat(24);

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
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'owner');
    await app.router.navigate(`/spaces/${TEAM}/settings`);

    // Alamat pengaturan yang lama membuka panel di halaman timnya.
    expect(await screen.findByRole('dialog', { name: 'Anggota dan pengaturan' })).toBeVisible();
    expect(app.router.state.location.pathname).toBe(`/spaces/${TEAM}`);
    const members = await screen.findByRole('region', { name: 'Anggota' });
    expect(await within(members).findByText('Rina')).toBeVisible();
    expect(within(members).getByText('Kamu')).toBeVisible();

    await user.selectOptions(within(members).getByLabelText('Peran Rina'), 'admin');
    await waitFor(async () => {
      expect((await app.db.rows('space_members').get(memberRow(OTHER, 'editor', 1).id))?.role).toBe(
        'admin',
      );
    });
    expect(await screen.findByText('Rina sekarang Admin')).toBeVisible();

    // Mengundang dari panel yang sama.
    await user.click(await screen.findByRole('button', { name: 'Undang' }));
    const invite = await screen.findByRole('region', { name: 'Undang anggota' });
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

  it('hanya undangan yang masih bisa dipakai yang tampil; email salah dijelaskan', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'owner');
    const invite = (n: number, email: string, used: number): SpaceInviteRow => ({
      id: `0193a000-0000-7000-8000-0000000000f${String(n)}`,
      space_id: TEAM,
      user_id: TEST_USER,
      email,
      role: 'editor',
      token_hash: `hash-${String(n)}`,
      expires_at: '2030-01-08T00:00:00.000Z',
      max_uses: 1,
      used_count: used,
      revoked_at: null,
      created_at: TS,
      updated_at: TS,
      deleted_at: null,
    });
    app.spaces.invites.set(TEAM, [
      invite(1, 'sudah@contoh.test', 1),
      invite(2, 'baru@contoh.test', 0),
    ]);
    await app.router.navigate(`/spaces/${TEAM}?view=people`);
    await user.click(await screen.findByRole('button', { name: 'Undang' }));
    const sheet = await screen.findByRole('region', { name: 'Undang anggota' });
    expect(await within(sheet).findByText('baru@contoh.test')).toBeVisible();
    expect(within(sheet).queryByText('sudah@contoh.test')).toBeNull();

    await user.type(within(sheet).getByLabelText('Email (opsional)'), 'salah');
    await user.click(within(sheet).getByRole('button', { name: 'Buat undangan' }));
    expect(within(sheet).getByText(/Masukkan email yang valid/)).toBeVisible();
    expect(app.spaces.calls.some((c) => c.method === 'createInvite')).toBe(false);

    await user.click(
      within(sheet).getByRole('button', { name: 'Batalkan undangan: baru@contoh.test' }),
    );
    expect(await within(sheet).findByText('Tidak ada undangan yang menunggu.')).toBeVisible();
  });

  it('memilih Pemilik pada peran anggota menanyakan dulu, lalu menyerahkan kepemilikan', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'owner');
    await app.router.navigate(`/spaces/${TEAM}/settings`);
    await user.selectOptions(await screen.findByLabelText('Peran Rina'), 'owner');
    const ask = await screen.findByRole('alertdialog', { name: 'Jadikan Rina pemilik?' });
    expect(app.spaces.calls.some((c) => c.method === 'transferOwnership')).toBe(false);
    await user.click(within(ask).getByRole('button', { name: 'Jadikan pemilik' }));
    await waitFor(() => {
      expect(app.spaces.calls.find((c) => c.method === 'transferOwnership')?.args).toEqual([
        TEAM,
        OTHER,
      ]);
    });
  });

  it('nama kosong dan menit di luar batas dijelaskan, bukan tombol yang mati', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'owner');
    await app.router.navigate(`/spaces/${TEAM}/settings`);
    const name = await screen.findByLabelText('Nama tim');
    await user.clear(name);
    const idle = screen.getByLabelText('Tanya kalau tidak ada aktivitas (menit)');
    await user.clear(idle);
    await user.type(idle, '90');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(screen.getByText('Isi nama timnya dulu.')).toBeVisible();
    expect(screen.getByText('Isi angka 1 sampai 30.')).toBeVisible();

    await user.type(name, 'Tim Sidang');
    await user.clear(idle);
    await user.type(idle, '10');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Pengaturan disimpan')).toBeVisible();
    await waitFor(async () => {
      expect(await app.db.rows('spaces').get(TEAM)).toMatchObject({
        name: 'Tim Sidang',
        settings: { idleMinutes: 10 },
      });
    });
  });

  it('pembaca tidak melihat undangan & pengaturan, dan bisa keluar dari ruang', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'viewer');
    await app.router.navigate(`/spaces/${TEAM}?view=people`);
    expect(await screen.findByRole('region', { name: 'Anggota' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Undang' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Waktu fokus minggu ini' })).toBeNull();

    expect(screen.queryByRole('region', { name: 'Nama, warna, dan timer' })).toBeNull();
    expect(screen.queryByLabelText('Peran Rina')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Keluar dari ruang' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Keluar dari Tim Skripsi?' });
    await user.click(within(ask).getByRole('button', { name: 'Keluar' }));
    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe('/spaces');
    });
    expect(app.spaces.calls.some((c) => c.method === 'leaveSpace')).toBe(true);
  });

  it('ruang yang tidak bisa dibuka menampilkan pesan, bukan halaman kosong', async () => {
    await renderApp(`/spaces/${TEAM}`);
    expect(await screen.findByRole('heading', { name: 'Ruang tidak ditemukan' })).toBeVisible();
    expect(screen.getByText(/kamu bukan anggotanya lagi/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Buka Produktif' })).toBeVisible();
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

    // Langsung mendarat di halaman timnya.
    expect(await screen.findByRole('heading', { level: 1, name: 'Tim Skripsi' })).toBeVisible();
    expect(app.router.state.location.pathname).toBe(`/spaces/${TEAM}`);
  });

  it('tautan yang salah: dijelaskan, dan ada jalan keluarnya', async () => {
    const { router } = await renderApp('/invite/salah-ketik');
    expect(await screen.findByRole('alert')).toHaveTextContent('Undangan tidak ditemukan');
    await userEvent.click(screen.getByRole('button', { name: 'Buka Produktif' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/focus');
    });
  });

  it('undangan kedaluwarsa menjelaskan alasannya dan yang bisa dilakukan', async () => {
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
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('sudah kedaluwarsa');
    expect(alert).toHaveTextContent('Minta undangan baru');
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

describe('papan pribadi dan papan tim', () => {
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

  it('tidak bercampur; Pembaca tidak bisa membuat board', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    await seedTeam(app.db, 'viewer');
    await app.db
      .rows('boards')
      .bulkPut([
        board('0193a000-0000-7000-8000-0000000000b1', TEST_SPACE, 'Papan Pribadi'),
        board('0193a000-0000-7000-8000-0000000000b2', TEAM, 'Papan Tim'),
      ]);
    await app.router.navigate('/focus?view=boards');
    await user.click(await screen.findByRole('radio', { name: 'Papan' }));
    await user.click(
      await screen.findByRole('button', { name: 'Pilih papan, sekarang Papan Pribadi' }),
    );

    expect(await screen.findByRole('menuitemradio', { name: 'Papan Pribadi' })).toBeVisible();
    expect(screen.queryByRole('menuitemradio', { name: 'Papan Tim' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Papan baru' })).toBeVisible();
    await user.keyboard('{Escape}');

    await app.router.navigate(`/spaces/${TEAM}`);
    expect(await screen.findByRole('note')).toHaveTextContent('Kamu Pembaca di ruang ini');
    // Tim hanya punya satu papan: tidak ada yang dipilih atau ditambah.
    expect(screen.queryByRole('button', { name: /^Pilih papan/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Papan baru' })).toBeNull();
  });
});

describe('daftar tim (About #244)', () => {
  it('alamat lama tab Tim membuka daftar tim; tim baru dibuat dari sana', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus?view=team');
    expect(await screen.findByRole('heading', { level: 1, name: 'Tim' })).toBeVisible();
    expect(app.router.state.location.pathname).toBe('/spaces');
    expect(await screen.findByText(/^Kamu belum punya tim\./)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Buat tim' }));
    const create = await screen.findByRole('dialog', { name: 'Tim baru' });
    await user.type(within(create).getByLabelText('Nama tim'), 'Panitia');
    await user.click(within(create).getByRole('button', { name: 'Buat' }));
    // Panelnya langsung terbuka supaya anggota bisa diundang.
    expect(await screen.findByRole('region', { name: 'Anggota' })).toBeVisible();
    expect(app.router.state.location.search).toBe('?panel=people');

    // Papannya sudah ada tanpa dibuat, walau halaman Tugas belum pernah dibuka.
    await waitFor(async () => expect(await app.db.rows('board_columns').count()).toBe(3));
    expect(await app.db.rows('boards').count()).toBe(1);
    await user.click(screen.getByRole('button', { name: 'Tutup' }));
    expect(await screen.findByRole('region', { name: 'Akan Dikerjakan' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Panitia' })).toBeVisible();
    // Foto anggota di kanan atas membukanya lagi.
    await user.click(screen.getByRole('button', { name: /^Anggota dan pengaturan/ }));
    expect(await screen.findByRole('dialog', { name: 'Anggota dan pengaturan' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Tutup' }));
    expect(screen.getByRole('region', { name: 'Selesai' })).toBeVisible();
  });

  it('anggota tidak membuat papan sendiri selama papan timnya belum sampai', async () => {
    const app = await renderApp('/focus');
    await seedTeam(app.db, 'editor');
    await app.router.navigate(`/spaces/${TEAM}`);
    expect(await screen.findByText('Papan tim belum siap')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Papan baru' })).toBeNull();
    expect(await app.db.rows('boards').count()).toBe(0);
  });

  it('gabung lewat tautan: tautan salah dijelaskan, yang benar membuka undangan', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/spaces');
    const field = await screen.findByLabelText('Tempel tautan undangan');
    await user.type(field, 'bukan tautan');
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    expect(await screen.findByText('Tautan undangan tidak dikenali.')).toBeVisible();
    await user.clear(field);
    await user.type(field, `https://contoh.test/invite/${TOKEN}`);
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe(`/invite/${TOKEN}`);
    });
  });

  it('editor hanya melihat jam fokusnya sendiri', async () => {
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'editor');
    await app.router.navigate(`/spaces/${TEAM}?view=people`);
    const week = await screen.findByRole('region', { name: 'Waktu fokus minggu ini' });
    // Belum ada yang tercatat: satu kalimat, bukan deretan batang kosong.
    expect(
      await within(week).findByText('Kamu belum mencatat waktu di ruang ini minggu ini.'),
    ).toBeVisible();
    const hour = 3_600_000;
    const session = (n: number, userId: string): RowOf<'activity_sessions'> => ({
      id: `0193a000-0000-7000-8000-0000000000b${String(n)}`,
      user_id: userId,
      space_id: TEAM,
      device_id: null,
      activity_type_id: '0193a000-0000-7000-8000-0000000000a9',
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'timer',
      started_at: new Date(Date.now() - hour).toISOString(),
      ended_at: new Date().toISOString(),
      paused_seconds: 0,
      active_seconds: 3600,
      note: null,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
      created_at: TS,
      updated_at: TS,
      deleted_at: null,
    });
    await app.db.rows('activity_sessions').bulkPut([session(1, TEST_USER), session(2, OTHER)]);
    expect(await within(week).findByText('Kamu')).toBeVisible();
    expect(within(week).queryByText('Rina')).toBeNull();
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
    const app = await renderApp('/focus');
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
    await app.router.navigate(`/spaces/${TEAM}/tracking`);
    const history = await screen.findByRole('region', { name: 'Riwayat' });
    expect(
      await within(history).findByText('Rina mengubah peran Kamu dari Editor menjadi Admin'),
    ).toBeVisible();
  });
});
