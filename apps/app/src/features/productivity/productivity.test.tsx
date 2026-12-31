import { newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { useTaskViewStore } from './lib/task-view-store';
import {
  createBoard,
  createCard,
  moveCard,
  updateColumn,
  type BoardRepos,
} from './lib/board-actions';

// Rabu, 9 Des 2026 pukul 10:00 WIB.
const NOW = new Date('2026-12-09T10:00:00+07:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  useTaskViewStore.setState({ boards: {} });
});
afterEach(() => {
  vi.useRealTimers();
});

function repos(db: LazyBreakerDb): BoardRepos {
  const deps = { now: Date.now, newId, userId: () => TEST_USER };
  return {
    boards: createRepository(db, 'boards', deps),
    columns: createRepository(db, 'board_columns', deps),
    cards: createRepository(db, 'cards', deps),
  };
}

async function seedBoard(db: LazyBreakerDb) {
  const r = repos(db);
  const board = await createBoard(r, { title: 'Papan Utama', spaceId: TEST_SPACE, existing: [] }, [
    'Akan Dikerjakan',
    'Sedang Dikerjakan',
    'Selesai',
  ]);
  const columns = (await db.rows('board_columns').toArray()).sort(
    (a, b) => a.position - b.position,
  );
  return { r, board, columns };
}

const liveCards = async (db: LazyBreakerDb) =>
  (await db.rows('cards').toArray()).filter((c) => c.deleted_at === null);

describe('aksi board', () => {
  it('kolom default: tiga kolom, terakhir = kolom selesai, semua di ruang board', async () => {
    const { db } = await renderApp('/focus?view=boards');
    const { board, columns } = await seedBoard(db);
    expect(columns.map((c) => [c.title, c.is_done_column, c.space_id])).toEqual([
      ['Akan Dikerjakan', false, TEST_SPACE],
      ['Sedang Dikerjakan', false, TEST_SPACE],
      ['Selesai', true, TEST_SPACE],
    ]);
    expect(board.space_id).toBe(TEST_SPACE);
  });

  it('pindah ke kolom selesai mengisi completed_at, keluar mengosongkan; posisi rata-rata tetangga', async () => {
    const { db } = await renderApp('/focus?view=boards');
    const { r, columns } = await seedBoard(db);
    const [todo, , done] = columns as [
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
    ];
    const a = await createCard(r, todo, 'A', [], NOW);
    const b = await createCard(r, done, 'B', await liveCards(db), NOW);
    const c = await createCard(r, done, 'C', await liveCards(db), NOW);
    expect(b.completed_at).toBe(NOW.toISOString());
    expect([b.position, c.position]).toEqual([1, 2]);

    await moveCard(r, a, done, 1, await liveCards(db), NOW);
    let moved = await db.rows('cards').get(a.id);
    expect(moved).toMatchObject({
      column_id: done.id,
      position: 1.5,
      completed_at: NOW.toISOString(),
    });

    await moveCard(r, moved as RowOf<'cards'>, todo, 0, await liveCards(db), NOW);
    moved = await db.rows('cards').get(a.id);
    expect(moved).toMatchObject({ column_id: todo.id, completed_at: null });
  });

  it('menandai kolom lain sebagai selesai mencabut tanda lama dan menyesuaikan kartu', async () => {
    const { db } = await renderApp('/focus?view=boards');
    const { r, columns } = await seedBoard(db);
    const [, doing, done] = columns as [
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
    ];
    const inDoing = await createCard(r, doing, 'Sedang', [], NOW);
    const inDone = await createCard(r, done, 'Sudah', await liveCards(db), NOW);
    await updateColumn(r, doing, { is_done_column: true }, columns, await liveCards(db), NOW);
    expect((await db.rows('board_columns').get(done.id))?.is_done_column).toBe(false);
    expect((await db.rows('cards').get(inDoing.id))?.completed_at).toBe(NOW.toISOString());
    expect((await db.rows('cards').get(inDone.id))?.completed_at).toBeNull();
  });
});

describe('layar Produktif', () => {
  it('tugas pertama cukup satu baris: papannya disiapkan sendiri', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=boards');
    const input = await screen.findByLabelText('Tugas baru');
    await user.click(screen.getByRole('button', { name: 'Tambah' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tulis dulu tugasnya.');
    expect(input).toHaveFocus();

    await user.selectOptions(screen.getByLabelText('Tenggat'), 'Besok');
    await user.type(input, 'Tugas Basis Data{Enter}');
    const todo = await screen.findByRole('region', { name: 'Akan Dikerjakan' });
    expect(
      await within(todo).findByRole('button', { name: 'Buka tugas Tugas Basis Data' }),
    ).toHaveTextContent('Besok');
    expect((await liveCards(db))[0]).toMatchObject({
      space_id: TEST_SPACE,
      due_at: '2026-12-10T16:59:00.000Z',
      assignee_id: null,
    });

    // Yang baru ditulis tetap paling atas, walau tenggatnya paling jauh.
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    // Baris tulisnya tetap satu dan tetap siap dipakai setelah papannya muncul.
    const again = screen.getByLabelText('Tugas baru');
    expect(again).toHaveValue('');
    expect(again).toHaveFocus();
    await user.type(again, 'Tanpa tenggat{Enter}');
    await waitFor(() => expect(within(todo).getAllByRole('listitem')).toHaveLength(2));
    expect(within(todo).getAllByRole('listitem')[0]).toHaveTextContent('Tanpa tenggat');
    expect(await db.rows('boards').count()).toBe(1);

    expect(screen.getByRole('button', { name: 'Pilih papan, sekarang Papan Utama' })).toBeVisible();
  }, 20_000);

  it('membuat papan, menambah tugas, lalu mengisi detailnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=boards');
    await seedBoard(db);
    await user.click(await screen.findByRole('button', { name: /^Pilih papan/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Papan baru' }));
    await user.click(screen.getByRole('button', { name: 'Buat' }));
    expect(screen.getByText('Tulis nama papannya dulu.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Nama papan'), 'Kuliah');
    await user.click(screen.getByRole('button', { name: 'Buat' }));

    // Membuat papan = 4 tulisan Dexie. Di suite penuh yang paralel, langkah ini pernah terukur
    // 1,0–1,4 detik, melewati batas bawaan findBy (1 detik).
    await screen.findByRole(
      'button',
      { name: 'Pilih papan, sekarang Kuliah' },
      { timeout: 10_000 },
    );
    const todo = await screen.findByRole('region', { name: 'Akan Dikerjakan' });
    expect(await screen.findByRole('region', { name: 'Selesai' })).toBeInTheDocument();
    await user.type(
      within(todo).getByLabelText('Tugas baru di Akan Dikerjakan'),
      'Tugas Basis Data{Enter}',
    );
    await waitFor(async () => expect(await liveCards(db)).toHaveLength(1));
    const [card] = await liveCards(db);
    expect(card).toMatchObject({ title: 'Tugas Basis Data', space_id: TEST_SPACE, priority: 2 });
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));

    await user.click(
      await within(todo).findByRole('button', { name: 'Buka tugas Tugas Basis Data' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Pilih label' }));
    await user.type(screen.getByLabelText('Label baru'), 'kuliah, basis data');
    await user.selectOptions(screen.getByLabelText('Prioritas'), 'Tinggi');
    // Baris tulis cepat di belakangnya juga punya isian Tenggat.
    const detail = within(screen.getByRole('dialog'));
    await user.type(detail.getByLabelText('Tenggat'), '2026-12-09');
    await user.type(screen.getByLabelText('Jam (opsional)'), '15:00');
    await user.click(screen.getByRole('button', { name: 'Tambah checklist' }));
    const first = screen.getByRole('group', { name: 'Checklist' });
    await user.type(within(first).getByLabelText('Butir baru'), 'ERD{Enter}');
    await user.type(within(first).getByLabelText('Butir baru'), 'Relasi{Enter}');
    await user.click(within(first).getByRole('checkbox', { name: 'ERD' }));
    expect(within(first).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    await user.click(within(first).getByRole('button', { name: 'Sembunyikan yang selesai' }));
    expect(within(first).queryByRole('checkbox', { name: 'ERD' })).toBeNull();
    // Checklist kedua dengan judul sendiri; judulnya langsung bisa diketik.
    await user.click(screen.getByRole('button', { name: 'Tambah checklist' }));
    await user.keyboard('Bahan bacaan');
    const second = screen.getByRole('group', { name: 'Bahan bacaan' });
    await user.type(within(second).getByLabelText('Butir baru'), 'Buku Date{Enter}');
    await user.type(screen.getByLabelText('Deskripsi'), '**Bab 3**');
    await user.click(screen.getByRole('button', { name: 'Lihat hasilnya' }));
    expect(screen.getByText('Bab 3').tagName).toBe('STRONG');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(async () =>
      expect((await liveCards(db))[0]).toMatchObject({
        labels: ['kuliah', 'basis data'],
        priority: 3,
        due_at: '2026-12-09T08:00:00.000Z',
        description: '**Bab 3**',
      }),
    );
    const saved = (await liveCards(db))[0];
    expect(saved?.checklist).toEqual([
      expect.objectContaining({ text: 'Checklist', title: true }),
      expect.objectContaining({ text: 'ERD', done: true }),
      expect.objectContaining({ text: 'Relasi', done: false }),
      expect.objectContaining({ text: 'Bahan bacaan', title: true }),
      expect.objectContaining({ text: 'Buku Date', done: false }),
    ]);
    // Judul tidak ikut dihitung di kartu.
    expect(await screen.findByLabelText('Checklist 1 dari 3')).toBeInTheDocument();
    expect(await screen.findByText('Hari ini, 15.00')).toBeInTheDocument();
  }, 20_000);

  it('menutup detail tanpa Simpan tetap menyimpan perubahannya, dan bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus');
    const { r, board, columns } = await seedBoard(db);
    const [todo, doing] = columns as [RowOf<'board_columns'>, RowOf<'board_columns'>];
    const card = await createCard(r, todo, 'Laporan', [], NOW);
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    const stored = async () => db.rows('cards').get(card.id);
    await router.navigate(`/focus/boards/${board.id}?card=${card.id}`);

    await user.selectOptions(await screen.findByLabelText('Prioritas'), 'Tinggi');
    await user.selectOptions(screen.getByLabelText('List'), doing.title);
    // Judul yang dikosongkan tidak ikut tersimpan; yang lain tetap.
    await user.clear(screen.getByLabelText('Judul'));
    await user.keyboard('{Escape}');
    await waitFor(async () =>
      expect(await stored()).toMatchObject({
        title: 'Laporan',
        priority: 3,
        column_id: doing.id,
      }),
    );
    expect(await screen.findByText('"Laporan" tersimpan')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () =>
      expect(await stored()).toMatchObject({ priority: 2, column_id: todo.id }),
    );

    // Membuka lalu menutup tanpa mengubah apa pun tidak menulis apa-apa.
    const before = (await stored())?.updated_at;
    vi.setSystemTime(new Date(NOW.getTime() + 120_000));
    await router.navigate(`/focus/boards/${board.id}?card=${card.id}`);
    await user.clear(await screen.findByLabelText('Judul'));
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(screen.getByText('Tulis judulnya dulu.')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await stored())?.updated_at).toBe(before);
  }, 20_000);

  it('lingkaran di kartu memindahkannya ke kolom selesai dan kembali', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus');
    const { r, board, columns } = await seedBoard(db);
    const [todo, , done] = columns as [
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
    ];
    await createCard(r, todo, 'Laporan', [], NOW);
    await router.navigate(`/focus/boards/${board.id}`);
    const circle = { name: 'Tandai Laporan selesai' };
    const inDone = within(await screen.findByRole('region', { name: 'Selesai' }));
    const inTodo = within(screen.getByRole('region', { name: 'Akan Dikerjakan' }));

    await user.click(await inTodo.findByRole('checkbox', circle));
    expect(await inDone.findByRole('checkbox', circle)).toBeChecked();
    expect(await screen.findByText('"Laporan" selesai')).toBeInTheDocument();
    expect((await liveCards(db))[0]).toMatchObject({ column_id: done.id });

    await user.click(inDone.getByRole('checkbox', circle));
    expect(await inTodo.findByRole('checkbox', circle)).not.toBeChecked();
    expect(await screen.findByText('"Laporan" pindah ke Akan Dikerjakan')).toBeInTheDocument();
    expect((await liveCards(db))[0]).toMatchObject({ column_id: todo.id, completed_at: null });
  });

  it('kartu menautkan whiteboard di ruang yang sama dan membukanya', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus');
    const { r, board, columns } = await seedBoard(db);
    await createCard(r, columns[0] as RowOf<'board_columns'>, 'Rangkum Bab 2', [], NOW);
    const whiteboard = await createRepository(db, 'whiteboards', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    }).create({
      space_id: TEST_SPACE,
      title: 'Peta Konsep',
      scene: { elements: [], appState: {} },
      scene_path: null,
      thumbnail_path: null,
      template: 'mindmap',
      version: 1,
      is_pinned: false,
      lock_user_id: null,
      lock_expires_at: null,
    });

    await router.navigate(`/focus/boards/${board.id}`);
    const todo = await screen.findByRole('region', { name: 'Akan Dikerjakan' });
    await user.click(await within(todo).findByRole('button', { name: 'Buka tugas Rangkum Bab 2' }));
    await user.click(
      await screen.findByRole('button', { name: 'Gambar, buku, dan perkiraan waktu' }),
    );
    // Papan yang masih kosong belum punya gambar, tetapi tetap bisa ditautkan.
    await user.click(await screen.findByRole('button', { name: 'Pilih gambar' }));
    const picker = await screen.findByRole('dialog', { name: 'Pilih gambar rancangan' });
    expect(within(picker).getByLabelText('Papan tulis')).toHaveDisplayValue('Peta Konsep');
    expect(await within(picker).findByRole('radio', { name: 'Seluruh papan' })).toBeChecked();
    await user.click(within(picker).getByRole('button', { name: 'Pasang' }));
    expect(await screen.findByRole('link', { name: /Peta Konsep/ })).toHaveAttribute(
      'href',
      `/workspace/${whiteboard.id}`,
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect((await liveCards(db))[0]?.linked_whiteboard_id).toBe(whiteboard.id),
    );
  }, 20_000);

  it('saringan prioritas menyembunyikan tugas lain dan mematikan geser', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus');
    const { r, board, columns } = await seedBoard(db);
    await createCard(r, columns[0] as RowOf<'board_columns'>, 'Penting', [], NOW).then((c) =>
      r.cards.update(c.id, { priority: 3 }),
    );
    await createCard(r, columns[0] as RowOf<'board_columns'>, 'Santai', await liveCards(db), NOW);
    await router.navigate(`/focus/boards/${board.id}`);

    expect(await screen.findByRole('button', { name: 'Buka tugas Santai' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pindahkan tugas Santai' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Saring' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Saring' }));
    await user.click(
      within(screen.getByRole('group', { name: 'Saring' })).getByRole('checkbox', {
        name: 'Tinggi',
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Buka tugas Santai' })).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Buka tugas Penting' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pindahkan tugas Penting' })).toBeNull();
    // Panelnya boleh ditutup; saringannya tetap disebut, supaya tugas yang hilang ada alasannya.
    await user.click(screen.getByRole('button', { name: 'Saring (1)' }));
    expect(
      screen.getByText('1 dari 2 tugas cocok. Selama disaring, tugas tidak bisa digeser.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hapus saringan' }));
    expect(await screen.findByRole('button', { name: 'Buka tugas Santai' })).toBeInTheDocument();
  });

  it('waktu kerja tampil di kartu, kolom, dan riwayat kartu', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus');
    const { r, board, columns } = await seedBoard(db);
    const card = await createCard(r, columns[0] as RowOf<'board_columns'>, 'Laporan', [], NOW);
    const sessions = createRepository(db, 'activity_sessions', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    });
    const type = await createRepository(db, 'activity_types', {
      now: Date.now,
      newId,
      userId: () => TEST_USER,
    }).create({
      slug: 'ngoding',
      name: 'Ngoding',
      icon: 'code',
      color: '#2563eb',
      is_productive: true,
      weight: 1,
      position: 0,
    });
    const base = {
      space_id: TEST_SPACE,
      device_id: null,
      activity_type_id: type.id,
      card_id: card.id,
      book_id: null,
      whiteboard_id: null,
      source: 'timer',
      paused_seconds: 0,
      note: null,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    } as const;
    await sessions.create({
      ...base,
      started_at: '2026-12-09T00:00:00.000Z',
      ended_at: '2026-12-09T01:00:00.000Z',
      active_seconds: 3600,
    });
    await sessions.create({
      ...base,
      started_at: '2026-12-09T02:40:00.000Z',
      ended_at: null,
      active_seconds: null,
    });

    // Sesi yang berjalan ikut terhitung (60 + 20 menit).
    await router.navigate(`/focus/boards/${board.id}`);
    const todo = await screen.findByRole('region', { name: 'Akan Dikerjakan' });
    expect(await within(todo).findByText('1 jam 20 mnt dikerjakan')).toBeInTheDocument();
    expect(within(todo).getByText('Timer sedang berjalan')).toBeInTheDocument();
    // Kartu yang sedang berjalan tidak menawarkan ▶ lagi.
    expect(within(todo).queryByRole('button', { name: 'Mulai fokus: Laporan' })).toBeNull();

    await user.click(within(todo).getByRole('button', { name: 'Buka tugas Laporan' }));
    const history = await screen.findByRole('region', { name: 'Waktu terpakai' });
    expect(history).toHaveTextContent('1 jam 20 mnt');
    expect(within(history).getAllByRole('listitem')).toHaveLength(2);
  });

  it('tugas yang mendesak tampil di Hari Ini, dan detailnya terbuka di tempat', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/');
    const { r, columns } = await seedBoard(db);
    const [todo, , done] = columns as [
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
    ];
    const late = await createCard(r, todo, 'Laporan', [], NOW);
    await r.cards.update(late.id, { due_at: '2026-12-08T10:00:00.000Z' });
    const finished = await createCard(r, done, 'Sudah beres', await liveCards(db), NOW);
    await r.cards.update(finished.id, { due_at: '2026-12-09T10:00:00.000Z' });
    const later = await createCard(r, todo, 'Bulan depan', await liveCards(db), NOW);
    await r.cards.update(later.id, { due_at: '2027-01-09T10:00:00.000Z' });

    const section = await screen.findByRole('region', { name: 'Tugas' });
    expect(await within(section).findByText('Laporan')).toBeInTheDocument();
    expect(within(section).getByText('Terlambat sejak kemarin')).toBeInTheDocument();
    expect(within(section).queryByText('Sudah beres')).toBeNull();
    expect(within(section).queryByText('Bulan depan')).toBeNull();
    await user.click(within(section).getByRole('link', { name: 'Laporan' }));
    const detail = within(await screen.findByRole('dialog', { name: 'Detail tugas' }));
    expect(detail.getByLabelText('Judul')).toHaveValue('Laporan');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('region', { name: 'Tugas' })).toBeInTheDocument();

    // Dari detailnya bisa ke papannya, yang terbuka di tab Tugas.
    await user.click(within(section).getByRole('link', { name: 'Laporan' }));
    await user.click(await screen.findByRole('link', { name: 'Papan Utama' }));
    expect(
      await screen.findByRole('button', { name: 'Pilih papan, sekarang Papan Utama' }),
    ).toBeVisible();
    expect(router.state.location).toMatchObject({ pathname: '/focus', search: '?view=boards' });
  });

  it('lingkaran menyelesaikan tugas dari Hari Ini, dan bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    const { r, columns } = await seedBoard(db);
    const [todo, , done] = columns as [
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
    ];
    const card = await createCard(r, todo, 'Laporan', [], NOW);
    await r.cards.update(card.id, { due_at: '2026-12-08T10:00:00.000Z' });
    // Jam tes berhenti; "Urungkan" mengenali baris yang berubah dari waktunya.
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    const stored = async () => db.rows('cards').get(card.id);

    await user.click(await screen.findByRole('checkbox', { name: 'Tandai Laporan selesai' }));
    await waitFor(async () => expect((await stored())?.column_id).toBe(done.id));
    expect((await stored())?.completed_at).not.toBeNull();
    // Tandanya sempat terlihat, lalu barisnya hilang.
    await waitFor(() => expect(screen.queryByRole('checkbox')).toBeNull(), { timeout: 3_000 });

    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('checkbox', { name: 'Tandai Laporan selesai' })).toBeVisible();
    expect(await stored()).toMatchObject({ column_id: todo.id, completed_at: null });
  });

  it('daftar tugas yang panjang dipotong lima baris dulu', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    const { r, columns } = await seedBoard(db);
    for (let i = 1; i <= 8; i += 1) {
      const card = await createCard(
        r,
        columns[0] as RowOf<'board_columns'>,
        `Tugas ${String(i)}`,
        await liveCards(db),
        NOW,
      );
      await r.cards.update(card.id, { due_at: `2026-12-0${String(i)}T10:00:00.000Z` });
    }
    const section = await screen.findByRole('region', { name: 'Tugas' });
    const more = await within(section).findByRole('button', { name: 'Tampilkan 3 lagi' });
    expect(within(section).getAllByRole('listitem')).toHaveLength(5);
    await user.click(more);
    expect(within(section).getAllByRole('listitem')).toHaveLength(8);
  });
});
