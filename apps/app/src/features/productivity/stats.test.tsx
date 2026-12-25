import { newId } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';

// Rabu, 9 Des 2026 pukul 10:00 WIB.
const NOW = new Date('2026-12-09T10:00:00+07:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const deps = () => ({ now: Date.now, newId, userId: () => TEST_USER });

async function seed(db: LazyBreakerDb) {
  const types = createRepository(db, 'activity_types', deps());
  const coding = await types.create({
    slug: 'ngoding',
    name: 'Ngoding',
    icon: 'code',
    color: '#7C3AED',
    is_productive: true,
    weight: 1,
    position: 1,
  });
  const sessions = createRepository(db, 'activity_sessions', deps());
  const session = (start: string, end: string, extra: { note?: string; rating?: number } = {}) =>
    sessions.create({
      space_id: TEST_SPACE,
      device_id: null,
      activity_type_id: coding.id,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'timer',
      started_at: new Date(start).toISOString(),
      ended_at: new Date(end).toISOString(),
      paused_seconds: 0,
      active_seconds: (Date.parse(end) - Date.parse(start)) / 1000,
      note: extra.note ?? null,
      focus_rating: extra.rating ?? null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    });
  // Kemarin 3 jam (target 180 tercapai), hari ini 1,5 jam.
  await session('2026-12-08T13:00:00+07:00', '2026-12-08T16:00:00+07:00');
  await session('2026-12-09T08:00:00+07:00', '2026-12-09T09:30:00+07:00', {
    note: '=SUM(A1), "rapi"',
    rating: 4,
  });
  await createRepository(db, 'goals', deps()).create({
    activity_type_id: coding.id,
    period: 'daily',
    target_minutes: 60,
    is_active: true,
  });
  return { coding };
}

describe('Statistik', () => {
  it('kosong: ajakan mulai fokus', async () => {
    await renderApp('/focus/stats');
    expect(
      await screen.findByText('Belum ada data produktif', {}, { timeout: 15_000 }),
    ).toBeInTheDocument();
  }, 20_000);

  it('hari ini: cincin target, per jenis, sesi, skor + rincian; minggu, target, streak', async () => {
    const { db } = await renderApp('/focus/stats');
    await seed(db);

    expect(
      await screen.findByRole('img', { name: '90 dari 180 menit produktif hari ini' }),
    ).toBeInTheDocument();
    const today = screen.getByRole('region', { name: 'Hari ini' });
    expect(within(today).getAllByText('Ngoding').length).toBeGreaterThan(0);
    // Total per jenis dan sesi memakai format waktu yang sama.
    expect(within(today).getAllByText('1 jam 30 mnt')).toHaveLength(2);
    expect(within(today).getByText('fokus 4/5')).toBeInTheDocument();

    // Hanya komponen produktif yang berlaku → 90/180 × 45 poin, dinormalisasi = 50.
    const score = screen.getByRole('region', { name: 'Skor harian' });
    expect(within(score).getByText('50')).toBeInTheDocument();
    expect(within(score).getByText('22.5/45 poin')).toBeInTheDocument();

    const week = screen.getByRole('region', { name: 'Minggu ini' });
    expect(within(week).getByText(/Target tercapai 1 dari 7 hari/)).toBeInTheDocument();
    const table = within(week).getByRole('table');
    expect(
      within(table).getByRole('row', { name: /Selasa 3\sjam target tercapai/ }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole('row', { name: /Rabu \(Hari ini\) 1\sjam\s30\smnt/ }),
    ).toBeInTheDocument();

    const goals = screen.getByRole('region', { name: 'Target per jenis' });
    expect(within(goals).getByText('1 jam 30 mnt dari 1 jam')).toBeInTheDocument();
    expect(within(goals).getByRole('progressbar', { name: 'Ngoding' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );

    const heat = screen.getByRole('region', { name: '12 minggu terakhir' });
    expect(within(heat).getByText('Streak 1 hari')).toBeInTheDocument();
    expect(within(heat).getByLabelText('Sel, 8 Des: 180 menit produktif')).toBeInTheDocument();
  }, 20_000);

  it('ekspor CSV memakai judul kolom i18n dan menetralkan formula', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/stats');
    await seed(db);
    let blob: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blob = b as Blob;
      return 'blob:csv';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    await user.click(await screen.findByRole('button', { name: 'Ekspor CSV' }));
    expect(click).toHaveBeenCalled();
    const text = (await (blob as Blob).text()).replace(/^\uFEFF/, '');
    const lines = text.split('\r\n');
    expect(lines[0]).toBe(
      'Tanggal,Mulai,Selesai,Jenis,Sumber,Menit aktif,Menit jeda,Catatan,Rating fokus',
    );
    expect(lines[2]).toBe(`2026-12-09,08:00,09:30,Ngoding,timer,90,0,"'=SUM(A1), ""rapi""",4`);
  }, 20_000);

  it('Hari Ini menampilkan menit produktif dan skor, lalu membuka statistik', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await seed(db);
    const card = await screen.findByRole('region', { name: 'Sejauh ini' });
    await user.click(
      await within(card).findByRole('button', { name: 'Skor hari ini 50 dari 100' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Skor harian' });
    expect(within(detail).getByText('Produktif vs target')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(card).getByRole('link', { name: 'Perkembangan' }));
    expect(
      await screen.findByRole('heading', { name: 'Perkembangan', level: 1 }),
    ).toBeInTheDocument();
  }, 20_000);
});
