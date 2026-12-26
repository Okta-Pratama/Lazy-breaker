import { newId, type RowOf, type SpaceRole } from '@lazy-breaker/core';
import { createRepository } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER, type RenderedApp } from '@/test/render-app';
import { createBoard, createCard } from './lib/board-actions';
import { useTimerStore } from './lib/timer-store';

const TEAM = '0193a000-0000-7000-8000-00000000bbbb';
const OTHER = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';
// Kamis, 10 Des 2026 pukul 10:00 WIB.
const NOW = new Date('2026-12-10T10:00:00+07:00');
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  useTimerStore.setState({ local: {}, startRequest: null, finishOpen: false });
});
afterEach(() => {
  vi.useRealTimers();
});

async function seedTeam(app: RenderedApp, role: SpaceRole) {
  await app.db.rows('spaces').put({
    id: TEAM,
    user_id: OTHER,
    kind: 'team',
    name: 'Tim Desain',
    color: null,
    settings: {},
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  });
  const member = (userId: string, r: SpaceRole, n: number): RowOf<'space_members'> => ({
    id: `0193a000-0000-7000-8000-0000000001${String(n).padStart(2, '0')}`,
    user_id: userId,
    space_id: TEAM,
    role: r,
    consented_at: TS,
    joined_at: TS,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  });
  await app.db
    .rows('space_members')
    .bulkPut([member(OTHER, 'owner', 1), member(TEST_USER, role, 2)]);
  app.spaces.profiles.set(TEAM, [
    { userId: TEST_USER, displayName: 'Okta', avatarPath: null },
    { userId: OTHER, displayName: 'Rina', avatarPath: null },
  ]);
  const deps = { now: Date.now, newId, userId: () => TEST_USER };
  const repos = {
    boards: createRepository(app.db, 'boards', deps),
    columns: createRepository(app.db, 'board_columns', deps),
    cards: createRepository(app.db, 'cards', deps),
  };
  const board = await createBoard(repos, { title: 'Papan Desain', spaceId: TEAM, existing: [] }, [
    'Akan',
    'Jalan',
    'Selesai',
  ]);
  const column = (await app.db.rows('board_columns').toArray()).find(
    (c) => c.board_id === board.id && !c.is_done_column,
  );
  if (!column) throw new Error('kolom tidak ada');
  const card = await createCard(repos, column, 'Logo', [], new Date());
  const type = (await app.db.rows('activity_types').toArray())[0];
  const typeId =
    type?.id ??
    (
      await createRepository(app.db, 'activity_types', deps).create({
        slug: 'desain',
        name: 'Desain',
        icon: 'pen',
        color: '#2563eb',
        is_productive: true,
        weight: 1,
        is_default: false,
        position: 1,
        deleted_at: null,
      } as never)
    ).id;
  return { board, card, typeId };
}

function session(
  over: Partial<RowOf<'activity_sessions'>> & { user_id: string; card_id: string },
): RowOf<'activity_sessions'> {
  return {
    id: crypto.randomUUID(),
    space_id: TEAM,
    device_id: null,
    activity_type_id: crypto.randomUUID(),
    book_id: null,
    whiteboard_id: null,
    source: 'timer',
    started_at: minutesAgo(90),
    ended_at: minutesAgo(30),
    paused_seconds: 0,
    active_seconds: 3600,
    note: null,
    focus_rating: null,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    ...over,
  };
}

describe('idle timer ruang tim', () => {
  it('kembali setelah idle → dialog; tetap hitung, buang, lalu buang & hentikan', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/');
    const { card, typeId } = await seedTeam(app, 'editor');
    const running = session({
      user_id: TEST_USER,
      card_id: card.id,
      activity_type_id: typeId,
      started_at: minutesAgo(60),
      ended_at: null,
      active_seconds: null,
    });
    await app.db.rows('activity_sessions').put(running);
    await screen.findByRole('region', { name: 'Timer berjalan' });

    // Status langsung: saya sedang mengerjakan kartu ini.
    await waitFor(() =>
      expect(app.realtime.myStatus.get(TEAM)).toMatchObject({
        user_id: TEST_USER,
        status: 'working',
        card_id: card.id,
      }),
    );

    // Pergi 10 menit (batas default ruang 5 menit), lalu kembali.
    app.idle.setLastInput(NOW.getTime() - 10 * 60_000);
    app.idle.activity();
    let dialog = await screen.findByRole('alertdialog', { name: 'Tadi sempat berhenti?' });
    await user.click(within(dialog).getByRole('button', { name: 'Tetap hitung' }));
    await waitFor(async () =>
      expect(await app.db.rows('activity_sessions').get(running.id)).toMatchObject({
        idle_seconds: 600,
        idle_kept_seconds: 600,
      }),
    );

    app.idle.setLastInput(NOW.getTime() - 6 * 60_000);
    app.idle.activity();
    dialog = await screen.findByRole('alertdialog', { name: 'Tadi sempat berhenti?' });
    await user.click(within(dialog).getByRole('button', { name: 'Jangan dihitung' }));
    await waitFor(async () =>
      expect(await app.db.rows('activity_sessions').get(running.id)).toMatchObject({
        idle_seconds: 960,
        idle_kept_seconds: 600,
      }),
    );

    app.idle.setLastInput(NOW.getTime() - 8 * 60_000);
    app.idle.activity();
    dialog = await screen.findByRole('alertdialog', { name: 'Tadi sempat berhenti?' });
    await user.click(
      within(dialog).getByRole('button', { name: 'Jangan dihitung, hentikan timer' }),
    );
    await waitFor(async () =>
      expect(await app.db.rows('activity_sessions').get(running.id)).toMatchObject({
        ended_at: minutesAgo(8),
        // 52 menit berjalan − 6 menit idle dibuang (10 menit idle dihitung tetap masuk).
        active_seconds: 52 * 60 - 360,
      }),
    );
    await waitFor(() => expect(app.realtime.myStatus.get(TEAM)?.status).toBe('online'));
  }, 20_000);

  it('Ruang Pribadi: batas idle 0 di Pengaturan Produktif mematikan dialog idle', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/settings/productivity');
    const { typeId } = await seedTeam(app, 'editor');
    const field = await screen.findByLabelText('Tanya kalau tidak ada aktivitas (menit)');
    expect(field).toHaveValue(5);
    await user.clear(field);
    await user.type(field, '0');
    await user.click(
      within(field.closest('form') as HTMLElement).getByRole('button', { name: 'Simpan' }),
    );
    await waitFor(async () => {
      const row = await app.db.rows('user_settings').get(TEST_USER);
      expect((row?.productivity as { idleAutoPauseMinutes?: number }).idleAutoPauseMinutes).toBe(0);
    });

    await app.db.rows('activity_sessions').put(
      session({
        user_id: TEST_USER,
        card_id: null as unknown as string,
        space_id: TEST_SPACE,
        activity_type_id: typeId,
        started_at: minutesAgo(60),
        ended_at: null,
        active_seconds: null,
      }),
    );
    await screen.findByRole('region', { name: 'Timer berjalan' });
    app.idle.setLastInput(NOW.getTime() - 30 * 60_000);
    app.idle.activity();
    await new Promise((r) => setTimeout(r, 300));
    expect(screen.queryByRole('alertdialog', { name: 'Tadi sempat berhenti?' })).toBeNull();
  }, 20_000);
});

describe('halaman tracking', () => {
  it('admin: status langsung anggota, laporan semua anggota, dan unduhan CSV', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/');
    const { card } = await seedTeam(app, 'admin');
    await app.db
      .rows('activity_sessions')
      .bulkPut([
        session({ user_id: OTHER, card_id: card.id, active_seconds: 5400 }),
        session({ user_id: TEST_USER, card_id: card.id, active_seconds: 1800, idle_seconds: 300 }),
      ]);
    const save = vi.spyOn(app.platform.fileExport, 'save').mockResolvedValue('saved');
    await app.router.navigate(`/spaces/${TEAM}`);

    // Status langsung ada di tab Tim, di baris orangnya.
    const members = await screen.findByRole('region', { name: 'Anggota' });
    const rina = (await within(members).findByText('Rina')).closest('li');
    if (!rina) throw new Error('baris Rina tidak ada');
    expect(within(members).getByText('Online')).toBeVisible();
    app.realtime.emitPresence(TEAM, [
      {
        user_id: OTHER,
        status: 'working',
        card_id: card.id,
        started_at: minutesAgo(15),
        platform: 'web',
      },
    ]);
    // Judul tugasnya dibaca dari database lokal, jadi bisa menyusul sesaat setelah barisnya.
    await waitFor(() => expect(rina).toHaveTextContent(/Mengerjakan Logo, 15\smnt/));

    await user.click(screen.getByRole('link', { name: 'Laporan lengkap' }));
    expect(await screen.findByRole('heading', { name: 'Laporan Tim Desain' })).toBeVisible();
    const report = await screen.findByRole('region', { name: 'Laporan jam' });
    const rowOf = (text: string) => within(report).getByText(text).closest('li');
    expect(within(report).getByText(/^2\sjam$/)).toBeVisible();
    expect(rowOf('Rina')).toHaveTextContent(/1 catatan.*1\sjam\s30\smnt/);
    expect(rowOf('Kamu')).toHaveTextContent(/1 catatan, 5\smnt jeda tidak dihitung.*30\smnt/);

    await user.selectOptions(screen.getByLabelText('Kelompokkan'), 'card');
    expect(rowOf('Logo')).toHaveTextContent(/2 catatan.*2\sjam/);

    await user.click(screen.getByRole('button', { name: 'Unduh laporan' }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const file = save.mock.calls[0]?.[0];
    expect(file?.name).toBe('laporan-Tim-Desain-2026-12-07_2026-12-13.csv');
    // BOM UTF-8 (Blob.text() membuangnya, jadi diperiksa per byte).
    const bytes = new Uint8Array((await file?.data.arrayBuffer()) ?? new ArrayBuffer(0));
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = await file?.data.text();
    expect(text).toContain('Logo,2.00,02:00,00:05,00:00,2');
    // CSV memakai nama asli, bukan "Kamu", karena dibaca orang lain.
    await user.selectOptions(screen.getByLabelText('Kelompokkan'), 'member');
    await user.click(screen.getByRole('button', { name: 'Unduh laporan' }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(await save.mock.calls[1]?.[0].data.text()).toContain('Okta,0.50,00:30,00:05,00:00,1');
  }, 20_000);

  it('editor hanya melihat laporannya sendiri; pembaca tidak melihat laporan & tombol timer', async () => {
    const app = await renderApp('/');
    const { card, board } = await seedTeam(app, 'editor');
    await app.db
      .rows('activity_sessions')
      .bulkPut([
        session({ user_id: OTHER, card_id: card.id, active_seconds: 5400 }),
        session({ user_id: TEST_USER, card_id: card.id, active_seconds: 1800 }),
      ]);
    await app.router.navigate(`/spaces/${TEAM}/tracking`);
    const report = await screen.findByRole('region', { name: 'Laporan jam' });
    expect(within(report).queryByText('Rina')).toBeNull();
    expect(within(report).getByText('Kamu').closest('li')).toHaveTextContent(/30\smnt/);
    expect(within(report).getByText(/^Ini laporanmu sendiri\./)).toBeVisible();

    const member = await app.db.rows('space_members').where('user_id').equals(TEST_USER).first();
    if (!member) throw new Error('anggota tidak ada');
    await app.db.rows('space_members').update(member.id, { role: 'viewer' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Riwayat Tim Desain' }),
    ).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Laporan jam' })).toBeNull();

    await app.router.navigate(`/focus/boards/${board.id}`);
    await screen.findByRole('button', { name: 'Buka tugas Logo' });
    expect(screen.queryByRole('button', { name: 'Mulai fokus: Logo' })).toBeNull();
  }, 20_000);

  it('perubahan Realtime di ruang langsung menjalankan sync; Hari Ini menyebut siapa yang online', async () => {
    const app = await renderApp('/');
    const { board, card } = await seedTeam(app, 'editor');
    await waitFor(() => expect(app.realtime.joined(TEAM)).toBe(true));
    app.realtime.emitPresence(TEAM, [
      { user_id: OTHER, status: 'online', card_id: null, started_at: null, platform: 'android' },
    ]);
    // Saya juga online, tetapi yang disebut hanya anggota lain.
    const team = await screen.findByRole('region', { name: 'Timmu sekarang' });
    expect(await within(team).findByText('Rina online')).toBeVisible();
    expect(within(team).getByRole('link', { name: 'Tim Desain' })).toBeVisible();

    const fromServer = {
      ...(await app.db.rows('cards').get(card.id)),
      id: crypto.randomUUID(),
      title: 'Poster dari Rina',
      board_id: board.id,
      updated_at: new Date().toISOString(),
    } as RowOf<'cards'>;
    app.gateway.serverWrite('cards', fromServer);
    app.realtime.emitChange(TEAM);
    await waitFor(async () =>
      expect((await app.db.rows('cards').get(fromServer.id))?.title).toBe('Poster dari Rina'),
    );
  }, 20_000);
});
