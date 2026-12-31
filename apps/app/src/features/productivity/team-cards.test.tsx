import { newId, type RowOf, type SpaceRole } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER, type RenderedApp } from '@/test/render-app';
import { createBoard, createCard } from './lib/board-actions';

const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const OTHER = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';

/** Ruang tim tempat TEST_USER menjadi anggota dengan `role`, pemiliknya Rina (OTHER). */
async function seedTeam(db: LazyBreakerDb, role: SpaceRole) {
  await db.rows('spaces').put({
    id: TEAM,
    user_id: OTHER,
    kind: 'team',
    name: 'Tim Skripsi',
    color: null,
    settings: {},
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  });
  const member = (userId: string, r: SpaceRole, n: number): RowOf<'space_members'> => ({
    id: `0193a000-0000-7000-8000-00000000000${String(n)}`,
    user_id: userId,
    space_id: TEAM,
    role: r,
    consented_at: TS,
    joined_at: TS,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  });
  await db.rows('space_members').bulkPut([member(OTHER, 'owner', 1), member(TEST_USER, role, 2)]);
}

const profiles = (app: Pick<RenderedApp, 'spaces'>) =>
  app.spaces.profiles.set(TEAM, [
    { userId: TEST_USER, displayName: 'Okta', avatarPath: null },
    { userId: OTHER, displayName: 'Rina', avatarPath: null },
  ]);

async function seedTeamBoard(db: LazyBreakerDb) {
  const deps = { now: Date.now, newId, userId: () => TEST_USER };
  const repos = {
    boards: createRepository(db, 'boards', deps),
    columns: createRepository(db, 'board_columns', deps),
    cards: createRepository(db, 'cards', deps),
  };
  const board = await createBoard(repos, { title: 'Papan Tim', spaceId: TEAM, existing: [] }, [
    'Akan',
    'Jalan',
    'Selesai',
  ]);
  const column = (await db.rows('board_columns').toArray())
    .filter((c) => c.board_id === board.id)
    .sort((a, b) => a.position - b.position)[0];
  if (!column) throw new Error('kolom tidak ada');
  const card = await createCard(repos, column, 'Bab 2', [], new Date());
  return { board, card };
}

describe('halaman tim (About #244)', () => {
  it('Rapat berisi tenggat tugas tim, tidak bercampur dengan jadwal milikku', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'editor');
    const { board, card } = await seedTeamBoard(app.db);
    await app.db.rows('cards').update(card.id, {
      due_at: new Date(Date.now() + 26 * 3_600_000).toISOString(),
      assignee_id: OTHER,
    });
    expect(await screen.findByText('Buat jadwal pertamamu')).toBeVisible();

    // Timnya ada di sidebar; bagiannya terbuka di bawah namanya.
    const teams = await screen.findByRole('list', { name: 'Tim' });
    await user.click(await within(teams).findByRole('link', { name: /Tim Skripsi/ }));
    const views = await screen.findByRole('list', { name: 'Bagian halaman tim' });
    await waitFor(() =>
      expect(within(views).getByRole('link', { name: 'Tugas' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    );
    await user.click(within(views).getByRole('link', { name: 'Rapat' }));
    expect(await screen.findByRole('link', { name: 'Bab 2' })).toHaveAttribute(
      'href',
      `/focus/boards/${board.id}?card=${card.id}`,
    );
    expect(await screen.findByText('Rina')).toBeVisible();
    expect(screen.queryByText('Buat jadwal pertamamu')).toBeNull();

    // Tautan jadwal (notifikasi, "Lihat jadwal") berarti jadwal milikku.
    await app.router.navigate('/schedule');
    expect(await screen.findByText('Buat jadwal pertamamu')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Bab 2' })).toBeNull();
  });

  it('papan langsung terbuka; bisa disaring menurut orangnya, dan tugas baru bisa ditugaskan', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    profiles(app);
    await seedTeam(app.db, 'editor');
    const { board, card } = await seedTeamBoard(app.db);
    // Tautan papan (notifikasi, pencarian) berakhir di halaman timnya.
    await app.router.navigate(`/focus/boards/${board.id}`);
    await waitFor(() => expect(app.router.state.location.pathname).toBe(`/spaces/${TEAM}`));
    expect(await screen.findByRole('button', { name: 'Buka tugas Bab 2' })).toBeVisible();

    const input = screen.getAllByLabelText(/^Tugas baru di /)[0] as HTMLElement;
    await user.type(input, 'Bab 3');
    const who = await screen.findByLabelText('Ditugaskan ke');
    expect(who).toHaveDisplayValue('Belum ada yang ambil');
    await screen.findByRole('option', { name: 'Rina' });
    await user.selectOptions(who, OTHER);
    await user.type(input, '{Enter}');
    expect(await screen.findByRole('button', { name: 'Buka tugas Bab 3' })).toBeVisible();
    const made = (await app.db.rows('cards').toArray()).find((c) => c.title === 'Bab 3');
    expect(made).toMatchObject({ assignee_id: OTHER, space_id: TEAM });

    await app.db.rows('cards').update(card.id, { assignee_id: TEST_USER });
    // Orangnya ada di dalam Saring, bersama tenggat dan prioritas.
    await user.click(screen.getByRole('button', { name: 'Saring' }));
    const filters = screen.getByRole('group', { name: 'Saring' });
    await user.click(within(filters).getByRole('checkbox', { name: 'Saya' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Buka tugas Bab 3' })).toBeNull(),
    );
    expect(await screen.findByRole('button', { name: 'Buka tugas Bab 2' })).toBeVisible();
    expect(screen.getByRole('img', { name: 'Ditugaskan ke Kamu' })).toBeVisible();
    await user.click(within(filters).getByRole('checkbox', { name: 'Saya' }));
    await user.click(within(filters).getByRole('checkbox', { name: 'Belum ada yang ambil' }));
    expect(await screen.findByText(/^Tidak ada tugas yang cocok/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Hapus saringan' }));
    expect(await screen.findByRole('button', { name: 'Buka tugas Bab 3' })).toBeVisible();
    expect(
      within(filters).getByRole('checkbox', { name: 'Belum ada yang ambil' }),
    ).not.toBeChecked();
  }, 20_000);

  it('lampiran: berkas terkirim, tautan ditempel, dan keduanya bisa dihapus', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus');
    await seedTeam(app.db, 'editor');
    const { card } = await seedTeamBoard(app.db);
    await app.router.navigate(`/spaces/${TEAM}?card=${card.id}`);
    const panel = await screen.findByRole('dialog', { name: 'Detail tugas' });

    await within(panel).findByRole('button', { name: 'Tambah berkas' });
    const picker = panel.querySelector<HTMLInputElement>('input[type="file"]');
    if (!picker) throw new Error('pemilih berkas tidak ada');
    await user.upload(picker, new File(['isi'], 'brief.pdf', { type: 'application/pdf' }));
    const files = await within(panel).findByRole('list', { name: 'Lampiran' });
    expect(within(files).getByRole('button', { name: /^brief\.pdf/ })).toBeVisible();
    const [row] = await app.db.rows('card_attachments').toArray();
    expect(row).toMatchObject({ card_id: card.id, space_id: TEAM, size_bytes: 3, url: null });
    expect(app.cardFiles.files.has(row?.file_path ?? '')).toBe(true);

    const link = within(panel).getByLabelText('Tempel tautan');
    await user.type(link, 'javascript:alert(1){Enter}');
    expect(await within(panel).findByRole('alert')).toHaveTextContent('Tautannya belum benar');
    await user.clear(link);
    await user.type(link, 'canva.com/logo{Enter}');
    expect(await within(files).findByRole('link', { name: /canva\.com/ })).toHaveAttribute(
      'href',
      'https://canva.com/logo',
    );
    await user.click(within(files).getByRole('button', { name: 'Hapus lampiran brief.pdf' }));
    await waitFor(() => expect(within(files).getAllByRole('listitem')).toHaveLength(1));
    expect(screen.getByLabelText('1 lampiran')).toBeInTheDocument();

    // Tanpa internet: dijelaskan, dan tidak ada baris yang menunjuk berkas yang tidak ada.
    app.cardFiles.online = false;
    await user.upload(picker, new File(['isi'], 'lain.pdf', { type: 'application/pdf' }));
    expect(await within(panel).findByRole('alert')).toHaveTextContent('belum terkirim');
    expect(await app.db.rows('card_attachments').count()).toBe(2);
  });

  it('tugas tim yang ditugaskan kepadaku tampil di papan Produktif, bernama timnya', async () => {
    const app = await renderApp('/focus?view=boards');
    await seedTeam(app.db, 'editor');
    const { card } = await seedTeamBoard(app.db);
    // Kutulis sendiri, tetapi belum ada yang mengambil: bukan tugasku.
    expect(await screen.findByText('Belum ada tugas. Tulis yang pertama di atas.')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Dari tim' })).toBeNull();
    await app.db.rows('cards').update(card.id, { assignee_id: TEST_USER });
    const fromTeams = await screen.findByRole('region', { name: 'Dari tim' });
    expect(within(fromTeams).getByRole('button', { name: 'Buka tugas Bab 2' })).toHaveTextContent(
      'Tim Skripsi',
    );
    // Selesai di sini berarti selesai di papan timnya, lalu hilang dari kolom ini.
    await userEvent
      .setup()
      .click(within(fromTeams).getByRole('checkbox', { name: 'Tandai Bab 2 selesai' }));
    await waitFor(async () =>
      expect((await app.db.rows('cards').get(card.id))?.completed_at).not.toBeNull(),
    );
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Dari tim' })).toBeNull());
  });
});

describe('kartu ruang tim', () => {
  it('menugaskan kartu, avatar tampil, dan komentar menyebut anggota', async () => {
    const user = userEvent.setup();
    const app = await renderApp('/focus?view=log');
    profiles(app);
    await seedTeam(app.db, 'editor');
    const { board, card } = await seedTeamBoard(app.db);
    await app.router.navigate(`/focus/boards/${board.id}?card=${card.id}`);

    await screen.findByRole('option', { name: 'Rina' });
    await user.selectOptions(screen.getByLabelText('Ditugaskan ke'), OTHER);
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () => {
      expect((await app.db.rows('cards').get(card.id))?.assignee_id).toBe(OTHER);
    });
    expect(await screen.findByLabelText('Ditugaskan ke Rina')).toBeVisible();
    // Simpan menulis beberapa hal lalu menutup panel (hapus ?card). Tunggu panel benar-benar
    // tertutup; kalau tidak, penutupan yang tertunda menutup panel yang dibuka di bawah ini.
    await waitFor(() => {
      expect(app.router.state.location.search).not.toContain('card=');
    });

    await app.router.navigate(`/focus/boards/${board.id}?card=${card.id}`);
    await screen.findByLabelText('Komentar baru');
    // Panel (Radix Dialog) memindahkan fokus ke tombol pertamanya (X) sesaat setelah terbuka, dan
    // kolom komentar bisa dipasang ulang React setelah ditemukan. Saat mesin sibuk, ketikan lalu
    // masuk ke tombol X dan spasi "menekannya" sehingga panel tertutup (terlihat dari log fokus).
    // Jadi: tunggu fokus awal, fokuskan kolom komentar yang SEKARANG ada di halaman, baru mengetik.
    const commentBox = () => screen.getByLabelText('Komentar baru');
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    });
    await waitFor(() => {
      act(() => commentBox().focus());
      expect(commentBox()).toHaveFocus();
    });
    await user.keyboard('Tolong cek @Ri');
    // Saran muncul setelah profil anggota dimuat (async); beri waktu saat semua paket dites bersamaan.
    await user.click(await screen.findByRole('button', { name: '@Rina' }, { timeout: 5_000 }));
    expect(commentBox()).toHaveValue('Tolong cek @Rina ');
    await user.click(screen.getByRole('button', { name: 'Kirim' }));
    await waitFor(async () => {
      const comments = await app.db
        .rows('card_comments')
        .where('card_id')
        .equals(card.id)
        .toArray();
      expect(comments).toHaveLength(1);
      expect(comments[0]?.mentions).toEqual([OTHER]);
    });
    expect(await screen.findByText('Tolong cek @Rina')).toBeVisible();
    // Banyak langkah UI; saat `pnpm verify` semua paket berjalan bersamaan.
  }, 20_000);

  it('Pembaca melihat kartu tanpa tombol simpan; Hari Ini menampilkan tugas untukku', async () => {
    const app = await renderApp('/focus?view=log');
    profiles(app);
    await seedTeam(app.db, 'viewer');
    const { board, card } = await seedTeamBoard(app.db);
    await app.db.rows('cards').update(card.id, { assignee_id: TEST_USER });

    await app.router.navigate(`/focus/boards/${board.id}?card=${card.id}`);
    expect(await screen.findByLabelText('Komentar baru')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Simpan' })).toBeNull();
    expect(screen.queryByPlaceholderText('Tambah tugas')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tambah list' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Atur papan' })).toBeNull();

    await app.router.navigate('/');
    // Yang ditugaskan ke saya tampil walau tanpa tenggat; papannya disebut sebagai gantinya.
    const section = await screen.findByRole('region', { name: 'Tugas' });
    expect(await within(section).findByText('Bab 2')).toBeVisible();
    expect(within(section).getByText('Tim Skripsi')).toBeVisible();
    // Pembaca tidak boleh memindahkan kartu, jadi tidak ada lingkaran yang pasti gagal.
    expect(within(section).queryByRole('checkbox')).toBeNull();
    expect(within(section).queryByRole('button', { name: /^Catat waktu/ })).toBeNull();

    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    await app.db.rows('cards').update(card.id, { due_at: hourAgo });
    expect(await within(section).findByText(/^Terlambat sejak /)).toBeVisible();
    expect(within(section).getAllByRole('listitem')).toHaveLength(1);

    // Begitu jadi tugas orang lain, ia tidak lagi ada di daftarku.
    await app.db.rows('cards').update(card.id, { assignee_id: OTHER });
    await waitFor(() => expect(screen.queryByText('Bab 2')).toBeNull());
  });
});
