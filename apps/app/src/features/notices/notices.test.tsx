import type { Notice, RowOf } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTICE_LOG_KEY, NOTICE_READ_KEY, recordNotices } from '@/app/data/notices';
import { renderApp, TEST_USER } from '@/test/render-app';

configure({ asyncUtilTimeout: 6000 });

const NOW = new Date('2026-12-30T10:20:00+07:00');
const TEAM = '0193a000-0000-7000-8000-00000000aaaa';
const OTHER = '22222222-2222-4222-8222-222222222222';
const TS = '2026-12-01T00:00:00.000Z';

const notice = (over: Partial<Notice>): Notice => ({
  id: '1',
  key: '1',
  kind: 'schedule',
  title: 'Kuliah Basis Data',
  body: 'Mulai 09.30',
  at: '2026-12-30T02:15:00.000Z',
  href: '/schedule/x?date=2026-12-30',
  ...over,
});

async function seed(db: LazyBreakerDb) {
  await db.kv.put({ key: NOTICE_READ_KEY, value: { before: '2026-12-29T00:00:00.000Z', ids: [] } });
  await db.kv.put({
    key: NOTICE_LOG_KEY,
    value: [
      notice({}),
      notice({
        id: '2',
        key: '2',
        kind: 'money',
        title: 'Bayar kos',
        body: 'Rp1.500.000, jatuh tempo 31 Des',
        at: '2026-12-30T02:00:00.000Z',
        href: '/finance',
      }),
      notice({
        id: '3',
        key: '3',
        kind: 'prayer',
        title: 'Sholat Isya',
        at: '2026-12-29T12:26:00.000Z',
      }),
      notice({ id: '4', key: '4', title: 'Belum waktunya', at: '2026-12-30T09:00:00.000Z' }),
    ],
  });
}

async function seedTeamActivity(db: LazyBreakerDb) {
  const team: RowOf<'spaces'> = {
    id: TEAM,
    user_id: OTHER,
    kind: 'team',
    name: 'Velora Air',
    color: null,
    settings: {},
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  };
  await db.rows('spaces').put(team);
  await db.kv.put({
    key: `spaces.profiles.${TEAM}`,
    value: [{ userId: OTHER, displayName: 'Rina', avatarPath: null }],
  });
  await db.rows('space_activity').put({
    id: '0193a000-0000-7000-8000-0000000000c1',
    space_id: TEAM,
    user_id: OTHER,
    kind: 'card_assigned',
    ref_table: 'cards',
    ref_id: '0193a000-0000-7000-8000-0000000000d1',
    payload: { title: 'Desain logo galon', board_id: 'b1', assignee_id: TEST_USER },
    created_at: '2026-12-30T01:40:00.000Z',
    updated_at: '2026-12-30T01:40:00.000Z',
  });
}

describe('halaman Pemberitahuan', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('yang belum dibaca di atas, jadwal hari ini satu baris kecil; yang belum waktunya tidak tampil', async () => {
    const { db } = await renderApp('/notices');
    await seed(db);
    await seedTeamActivity(db);
    const fresh = await screen.findByRole('region', { name: 'Baru' });
    await waitFor(() => expect(within(fresh).getAllByRole('listitem')).toHaveLength(2));
    const rows = within(fresh).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent(/^Uang, belum dibaca09[.:]00Bayar kos/);
    expect(rows[1]).toHaveTextContent(
      /^Tim, belum dibaca08[.:]40Rina menugaskanmuDesain logo galon, Velora Air$/,
    );
    expect(screen.getByText('2 baru')).toBeVisible();
    // Uang disebut lebih dulu daripada kabar tim, karena ada tanggalnya.
    expect(screen.getByText('Jangan lupa: Bayar kos')).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Jadwal hari ini' })).getByRole('listitem'),
    ).toHaveTextContent(/^09[.:]15Kuliah Basis DataMulai 09\.30$/);
    expect(screen.queryByText('Belum waktunya')).toBeNull();
  });

  it('jadwal kemarin baru terlihat lewat "Lihat semua"', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/notices');
    await seed(db);
    const seeAll = await screen.findByRole('button', { name: 'Lihat semua' });
    expect(screen.queryByText('Sholat Isya')).toBeNull();
    await user.click(seeAll);
    expect(screen.getByRole('radio', { name: 'Jadwal' })).toHaveFocus();
    expect(
      within(screen.getByRole('region', { name: 'Kemarin' })).getByText('Sholat Isya'),
    ).toBeVisible();
    expect(screen.queryByText('Bayar kos')).toBeNull();
  });

  it('disaring per jenis, dan membuka satu baris menandainya sudah dibaca', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/notices');
    await seed(db);
    await user.click(await screen.findByRole('radio', { name: 'Uang' }));
    expect(screen.getAllByRole('listitem').filter((li) => li.closest('main'))).toHaveLength(1);
    await user.click(screen.getByRole('link', { name: 'Bayar kos' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/finance'));
    await waitFor(async () =>
      expect((await db.kv.get(NOTICE_READ_KEY))?.value).toMatchObject({ ids: ['2'] }),
    );
  });

  it('"Tandai dibaca" menghapus angka di lonceng', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/notices');
    await seed(db);
    expect(
      await screen.findByRole('button', { name: 'Pemberitahuan, 1 belum dibaca' }),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Tandai dibaca' }));
    expect(await screen.findByRole('button', { name: 'Pemberitahuan' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tandai dibaca' })).toBeNull();
    expect(screen.getByText('Semua sudah kamu baca.')).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Sudah dibaca' })).getByText('Bayar kos'),
    ).toBeVisible();
  });

  it('kosong: menjelaskan apa yang nanti muncul', async () => {
    await renderApp('/notices');
    expect(await screen.findByText('Tidak ada yang baru')).toBeVisible();
    expect(screen.getByText(/akan terkumpul di sini/)).toBeVisible();
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('panel dari lonceng di sidebar', () => {
  it('terbuka di atas halaman yang sama, lalu lonceng dan Esc menutupnya', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/finance');
    const bell = await screen.findByRole('button', { name: 'Pemberitahuan' });
    await user.click(bell);
    expect(await screen.findByRole('dialog', { name: 'Pemberitahuan' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/finance');
    await user.click(bell);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(bell);
    await screen.findByRole('dialog', { name: 'Pemberitahuan' });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

it('recordNotices: pertama kali, yang sudah lewat dianggap terbaca', async () => {
  const { db } = await renderApp('/notices');
  await db.kv.bulkDelete([NOTICE_LOG_KEY, NOTICE_READ_KEY]);
  await recordNotices(db, [notice({ at: '2026-12-31T00:00:00.000Z' })], NOW);
  expect((await db.kv.get(NOTICE_READ_KEY))?.value).toEqual({
    before: NOW.toISOString(),
    ids: [],
  });
  expect((await db.kv.get(NOTICE_LOG_KEY))?.value).toHaveLength(1);
});
