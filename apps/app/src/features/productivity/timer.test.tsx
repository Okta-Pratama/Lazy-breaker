import { newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { useTimerStore } from './lib/timer-store';

configure({ asyncUtilTimeout: 4000 });

// Rabu, 9 Des 2026 pukul 10:00 WIB.
const NOW = new Date('2026-12-09T10:00:00+07:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  useTimerStore.setState({ local: {}, startRequest: null, finishOpen: false });
});
afterEach(() => {
  vi.useRealTimers();
});

const deps = () => ({ now: Date.now, newId, userId: () => TEST_USER });

async function seedTypes(db: LazyBreakerDb) {
  const repo = createRepository(db, 'activity_types', deps());
  const coding = await repo.create({
    slug: 'ngoding',
    name: 'Ngoding',
    icon: 'code',
    color: '#2563eb',
    is_productive: true,
    weight: 1,
    position: 0,
  });
  const study = await repo.create({
    slug: 'belajar',
    name: 'Belajar',
    icon: 'graduation-cap',
    color: '#16a34a',
    is_productive: true,
    weight: 1,
    position: 1,
  });
  return { coding, study };
}

const sessions = async (db: LazyBreakerDb) =>
  (await db.rows('activity_sessions').toArray()).filter((s) => s.deleted_at === null);

async function startFree(user: ReturnType<typeof userEvent.setup>, typeName: string) {
  await user.click(await screen.findByRole('button', { name: 'Mulai fokus' }));
  await user.click(await screen.findByRole('radio', { name: typeName }));
  await user.click(screen.getByRole('button', { name: 'Mulai' }));
}

describe('timer global', () => {
  it('mulai bebas, jeda, lanjut, lalu selesai dengan catatan dan rating', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus');
    const { coding, study } = await seedTypes(db);

    await startFree(user, 'Ngoding');
    const bar = await screen.findByRole('region', { name: 'Sesi berjalan' });
    await waitFor(async () => expect(await sessions(db)).toHaveLength(1));
    const [started] = await sessions(db);
    expect(started).toMatchObject({
      activity_type_id: coding.id,
      card_id: null,
      space_id: TEST_SPACE,
      source: 'timer',
      started_at: NOW.toISOString(),
      ended_at: null,
      paused_seconds: 0,
    });

    // 10 menit kerja, jeda 5 menit, lanjut, 15 menit kerja lagi.
    vi.setSystemTime(new Date(NOW.getTime() + 10 * 60_000));
    await user.click(within(bar).getByRole('button', { name: 'Jeda' }));
    expect(await within(bar).findByText('Dijeda')).toBeInTheDocument();
    vi.setSystemTime(new Date(NOW.getTime() + 15 * 60_000));
    await user.click(within(bar).getByRole('button', { name: 'Lanjut' }));
    await waitFor(async () => expect((await sessions(db))[0]?.paused_seconds).toBe(300));

    vi.setSystemTime(new Date(NOW.getTime() + 30 * 60_000));
    await user.click(within(bar).getByRole('button', { name: 'Selesaikan sesi' }));
    expect(await screen.findByText('Waktu aktif: 25:00')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Jenis aktivitas'), study.id);
    await user.type(screen.getByLabelText('Catatan (opsional)'), 'Bab 3 beres');
    await user.click(screen.getByRole('radio', { name: '4' }));
    await user.click(screen.getByRole('button', { name: 'Simpan sesi' }));

    await waitFor(async () =>
      expect((await sessions(db))[0]).toMatchObject({
        activity_type_id: study.id,
        ended_at: new Date(NOW.getTime() + 30 * 60_000).toISOString(),
        paused_seconds: 300,
        active_seconds: 1500,
        note: 'Bab 3 beres',
        focus_rating: 4,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Sesi berjalan' })).toBeNull());
  }, 20_000);

  it('memulai sesi baru saat ada sesi berjalan meminta mengakhiri sesi sebelumnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus');
    const { coding, study } = await seedTypes(db);

    await startFree(user, 'Ngoding');
    await screen.findByRole('region', { name: 'Sesi berjalan' });
    vi.setSystemTime(new Date(NOW.getTime() + 20 * 60_000));

    await user.click(screen.getByRole('button', { name: 'Mulai fokus' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Akhiri sesi sebelumnya?' });
    await user.click(within(dialog).getByRole('button', { name: 'Akhiri & mulai' }));
    await user.click(await screen.findByRole('radio', { name: 'Belajar' }));
    await user.click(screen.getByRole('button', { name: 'Mulai' }));

    await waitFor(async () => expect(await sessions(db)).toHaveLength(2));
    const all = await sessions(db);
    const first = all.find((s) => s.activity_type_id === coding.id) as RowOf<'activity_sessions'>;
    const second = all.find((s) => s.activity_type_id === study.id) as RowOf<'activity_sessions'>;
    expect(first).toMatchObject({ ended_at: second.started_at, active_seconds: 1200 });
    expect(second.ended_at).toBeNull();
  }, 20_000);

  it('menolak catatan manual di masa depan lalu menyimpan yang valid', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus');
    const { coding } = await seedTypes(db);

    await user.click(await screen.findByRole('button', { name: 'Catat manual' }));
    await user.selectOptions(await screen.findByLabelText('Jenis aktivitas'), coding.id);
    const date = screen.getByLabelText('Tanggal');
    const start = screen.getByLabelText('Jam mulai');
    const duration = screen.getByLabelText('Durasi (menit)');
    await user.clear(date);
    await user.type(date, '2026-12-09');
    await user.clear(start);
    await user.type(start, '09:30');
    await user.clear(duration);
    await user.type(duration, '60');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Waktu selesai tidak boleh di masa depan.')).toBeInTheDocument();

    await user.clear(start);
    await user.type(start, '08:00');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Aktivitas manual tersimpan.')).toBeInTheDocument();
    const [saved] = await sessions(db);
    expect(saved).toMatchObject({
      source: 'manual',
      activity_type_id: coding.id,
      space_id: TEST_SPACE,
      started_at: '2026-12-09T01:00:00.000Z',
      ended_at: '2026-12-09T02:00:00.000Z',
      active_seconds: 3600,
    });
  }, 20_000);
});

describe('pengaturan Produktif', () => {
  it('menambah jenis aktivitas dan target per jenis', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/productivity');
    await seedTypes(db);

    expect(await screen.findByRole('heading', { name: 'Produktif', level: 1 })).toBeInTheDocument();
    await user.type(await screen.findByLabelText('Jenis baru'), 'Desain UI');
    await user.click(screen.getByRole('button', { name: 'Tambah jenis' }));
    await waitFor(async () =>
      expect(
        (await db.rows('activity_types').toArray()).find((x) => x.name === 'Desain UI'),
      ).toMatchObject({ slug: 'desain-ui', weight: 1, is_productive: true, position: 2 }),
    );

    await user.click(screen.getByRole('button', { name: 'Tambah target' }));
    await waitFor(async () => expect(await db.rows('goals').count()).toBe(1));
    const [goal] = await db.rows('goals').toArray();
    expect(goal).toMatchObject({ is_active: true });
    expect(goal?.deleted_at).toBeNull();
  }, 20_000);
});
