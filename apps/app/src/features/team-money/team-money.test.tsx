import { newId, type RowOf, type SpaceRole } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const RINA = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';

async function openMoney(role: SpaceRole) {
  const app = await renderApp('/focus');
  await app.db.rows('spaces').put({
    id: TEAM,
    user_id: RINA,
    kind: 'team',
    name: 'Velora Air',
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
  await app.db
    .rows('space_members')
    .bulkPut([member(RINA, 'owner', 1), member(TEST_USER, role, 2)]);
  app.spaces.profiles.set(TEAM, [
    { userId: TEST_USER, displayName: 'Okta', avatarPath: null },
    { userId: RINA, displayName: 'Rina', avatarPath: null },
  ]);
  return app;
}

/** Catatan yang sudah dibuat Rina. */
async function rinaPaid(db: LazyBreakerDb, projectId: string | null = null) {
  const repo = createRepository(db, 'space_money', { now: Date.now, newId, userId: () => RINA });
  return repo.create({
    space_id: TEAM,
    project_id: projectId,
    card_id: null,
    kind: 'out',
    amount: 300_000,
    entry_date: '2026-12-05',
    note: 'Cetak brosur',
    receipt_path: null,
    receipt_name: null,
    receipt_type: null,
  });
}

const money = async (db: LazyBreakerDb) =>
  (await db.rows('space_money').toArray()).filter((e) => e.deleted_at === null);

describe('keuangan tim (About #251)', () => {
  it('admin membuat project, mencatat uang keluar dengan nota, dan sisanya terhitung', async () => {
    const user = userEvent.setup();
    const app = await openMoney('admin');
    await app.router.navigate(`/spaces/${TEAM}?view=money`);

    await user.click(await screen.findByRole('button', { name: 'Tambah project' }));
    await user.type(screen.getByLabelText('Nama project'), 'Label galon');
    await user.type(screen.getByLabelText(/^Anggaran/), '1000000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await user.click(await screen.findByRole('button', { name: /^Label galon/ }));

    await user.click(screen.getByRole('button', { name: 'Catat uang' }));
    const sheet = await screen.findByRole('dialog', { name: 'Catat uang' });
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    expect(within(sheet).getByText('Tulis jumlahnya dulu.')).toBeInTheDocument();
    await user.type(within(sheet).getByLabelText('Jumlah'), '1250000');
    await user.type(within(sheet).getByLabelText('Keterangan'), 'Cetak stiker');
    const picker = sheet.querySelector<HTMLInputElement>('input[type="file"]');
    if (!picker) throw new Error('pemilih nota tidak ada');
    await user.upload(picker, new File(['x'], 'nota.pdf', { type: 'application/pdf' }));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));

    // Projectnya mengikuti yang sedang dibuka.
    expect(
      await screen.findByText('Lewat Rp250.000 dari anggaran Rp1.000.000'),
    ).toBeInTheDocument();
    const [row] = await money(app.db);
    expect(row).toMatchObject({ kind: 'out', amount: 1_250_000, user_id: TEST_USER });
    expect(row?.project_id).not.toBeNull();
    expect(app.receipts.files.has(row?.receipt_path ?? '')).toBe(true);
    expect(screen.getByRole('button', { name: 'Buka nota nota.pdf' })).toBeInTheDocument();
  });

  it('nota yang gagal terkirim dijelaskan dan catatannya belum dibuat', async () => {
    const user = userEvent.setup();
    const app = await openMoney('admin');
    app.receipts.online = false;
    await app.router.navigate(`/spaces/${TEAM}?view=money`);
    await user.click(await screen.findByRole('button', { name: 'Catat uang' }));
    const sheet = await screen.findByRole('dialog', { name: 'Catat uang' });
    await user.type(within(sheet).getByLabelText('Jumlah'), '5000');
    const picker = sheet.querySelector<HTMLInputElement>('input[type="file"]');
    if (!picker) throw new Error('pemilih nota tidak ada');
    await user.upload(picker, new File(['x'], 'nota.pdf', { type: 'application/pdf' }));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('belum terkirim');
    expect(await money(app.db)).toHaveLength(0);
    // Tetap bisa disimpan tanpa nota.
    await user.click(within(sheet).getByRole('button', { name: 'Hapus nota' }));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    await waitFor(async () => expect(await money(app.db)).toHaveLength(1));
  });

  it('penyunting hanya mencatat setorannya, dan tidak bisa mengubah catatan orang lain', async () => {
    const user = userEvent.setup();
    const app = await openMoney('editor');
    await rinaPaid(app.db);
    await app.router.navigate(`/spaces/${TEAM}?view=money`);
    expect(await screen.findByText('Cetak brosur')).toBeVisible();
    expect(screen.getByText(/Dicatat Rina/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ubah Cetak brosur/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tambah project' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Catat setoran' }));
    const sheet = await screen.findByRole('dialog', { name: 'Catat setoran' });
    expect(within(sheet).queryByRole('radio', { name: 'Uang keluar' })).toBeNull();
    await user.type(within(sheet).getByLabelText('Jumlah'), '100000');
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('button', { name: /^Ubah Uang masuk/ })).toBeInTheDocument();
    const mine = (await money(app.db)).find((e) => e.user_id === TEST_USER);
    expect(mine).toMatchObject({ kind: 'in', amount: 100_000 });
    // 100.000 masuk dikurangi 300.000 keluar.
    const totals = screen.getByRole('region', { name: 'Sisa uang tim' });
    expect(within(totals).getByText('\u2212Rp200.000')).toBeInTheDocument();
  });

  it('pembaca hanya melihat', async () => {
    const app = await openMoney('viewer');
    await rinaPaid(app.db);
    await app.router.navigate(`/spaces/${TEAM}?view=money`);
    expect(await screen.findByText('Cetak brosur')).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Catat/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Unduh CSV' })).toBeInTheDocument();
  });

  it('menghapus project memindahkan catatannya ke Umum', async () => {
    const user = userEvent.setup();
    const app = await openMoney('admin');
    const projects = createRepository(app.db, 'space_projects', {
      now: Date.now,
      newId,
      userId: () => RINA,
    });
    const project = await projects.create({ space_id: TEAM, name: 'Brosur', budget: null });
    await rinaPaid(app.db, project.id);
    await app.router.navigate(`/spaces/${TEAM}?view=money`);
    await user.click(await screen.findByRole('button', { name: /^Brosur/ }));
    await user.click(screen.getByRole('button', { name: 'Ubah project Brosur' }));
    await user.click(screen.getByRole('button', { name: 'Hapus' }));
    const confirm = await screen.findByRole('alertdialog');
    await user.click(within(confirm).getByRole('button', { name: 'Hapus' }));
    await user.click(await screen.findByRole('button', { name: /^Umum/ }));
    expect(screen.queryByRole('button', { name: /^Brosur/ })).toBeNull();
    expect(screen.getByText('Cetak brosur')).toBeVisible();
  });
});
