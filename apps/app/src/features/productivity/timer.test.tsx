import { newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { useTimerStore } from './lib/timer-store';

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

/** Bar catatan waktu: tulis yang dikerjakan, pilih jenis, ▶ Mulai (langsung tanpa lembar). */
async function quickStart(user: ReturnType<typeof userEvent.setup>, typeId: string, note: string) {
  const bar = await screen.findByRole('form', { name: 'Mulai catat waktu' });
  await user.type(within(bar).getByLabelText('Sedang mengerjakan apa?'), note);
  await user.selectOptions(within(bar).getByLabelText('Jenis aktivitas'), typeId);
  await user.click(within(bar).getByRole('button', { name: 'Mulai' }));
}

async function seedFinished(
  db: LazyBreakerDb,
  input: { typeId: string; start: string; end: string; note: string },
) {
  const repo = createRepository(db, 'activity_sessions', deps());
  const seconds = (Date.parse(input.end) - Date.parse(input.start)) / 1000;
  return repo.create({
    space_id: TEST_SPACE,
    device_id: null,
    activity_type_id: input.typeId,
    card_id: null,
    book_id: null,
    whiteboard_id: null,
    source: 'timer',
    started_at: new Date(input.start).toISOString(),
    ended_at: new Date(input.end).toISOString(),
    paused_seconds: 0,
    active_seconds: seconds,
    note: input.note,
    focus_rating: null,
    idle_seconds: 0,
    idle_kept_seconds: 0,
  });
}

describe('timer global', () => {
  it('mulai dari bar catatan waktu, jeda, lanjut, lalu selesai dengan catatan dan rating', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=log');
    const { coding, study } = await seedTypes(db);

    await quickStart(user, coding.id, 'Bab 3');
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
      note: 'Bab 3',
    });
    // Bar catatan waktu ikut menampilkan sesi berjalan.
    expect(await screen.findByRole('region', { name: 'Sedang dikerjakan' })).toHaveTextContent(
      'Bab 3',
    );

    // 10 menit kerja, jeda 5 menit, lanjut, 15 menit kerja lagi.
    vi.setSystemTime(new Date(NOW.getTime() + 10 * 60_000));
    await user.click(within(bar).getByRole('button', { name: 'Jeda' }));
    expect(await within(bar).findByText('Dijeda')).toBeInTheDocument();
    vi.setSystemTime(new Date(NOW.getTime() + 15 * 60_000));
    await user.click(within(bar).getByRole('button', { name: 'Lanjut' }));
    await waitFor(async () => expect((await sessions(db))[0]?.paused_seconds).toBe(300));

    vi.setSystemTime(new Date(NOW.getTime() + 30 * 60_000));
    await user.click(within(bar).getByRole('button', { name: 'Selesaikan sesi' }));
    expect(await screen.findByText('Waktu aktif: 25 mnt')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Jenis aktivitas'), study.id);
    const note = screen.getByLabelText('Catatan (opsional)');
    expect(note).toHaveValue('Bab 3');
    await user.clear(note);
    await user.type(note, 'Bab 3 beres');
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

  it('▶ lanjutkan entri saat ada sesi berjalan meminta mengakhiri sesi sebelumnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=log');
    const { coding, study } = await seedTypes(db);
    const earlier = await seedFinished(db, {
      typeId: study.id,
      start: '2026-12-09T07:00:00+07:00',
      end: '2026-12-09T08:00:00+07:00',
      note: 'Latihan soal',
    });

    await quickStart(user, coding.id, 'Fitur login');
    await screen.findByRole('region', { name: 'Sesi berjalan' });
    vi.setSystemTime(new Date(NOW.getTime() + 20 * 60_000));

    await user.click(await screen.findByRole('button', { name: 'Lanjutkan Latihan soal' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Akhiri sesi sebelumnya?' });
    await user.click(within(dialog).getByRole('button', { name: 'Akhiri & mulai' }));

    await waitFor(async () => expect(await sessions(db)).toHaveLength(3));
    const all = await sessions(db);
    const first = all.find((s) => s.activity_type_id === coding.id) as RowOf<'activity_sessions'>;
    const resumed = all.find(
      (s) => s.id !== earlier.id && s.activity_type_id === study.id,
    ) as RowOf<'activity_sessions'>;
    expect(first).toMatchObject({ ended_at: resumed.started_at, active_seconds: 1200 });
    expect(resumed).toMatchObject({ ended_at: null, note: 'Latihan soal' });
  }, 20_000);

  it('catatan waktu per hari: ubah jam sesi dan hapus sesi', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=log');
    const { coding, study } = await seedTypes(db);
    const morning = await seedFinished(db, {
      typeId: coding.id,
      start: '2026-12-09T07:00:00+07:00',
      end: '2026-12-09T08:00:00+07:00',
      note: 'Refactor API',
    });
    const yesterday = await seedFinished(db, {
      typeId: study.id,
      start: '2026-12-08T19:00:00+07:00',
      end: '2026-12-08T19:30:00+07:00',
      note: 'Baca jurnal',
    });

    const today = await screen.findByRole('region', { name: /Hari ini/ });
    expect(today).toHaveTextContent('Total 1 jam');
    expect(today).toHaveTextContent('07.00–08.00');
    expect(await screen.findByRole('region', { name: /Kemarin/ })).toHaveTextContent(
      'Total 30 mnt',
    );

    // Jam selesai digeser ke 08:45 → waktu aktif 1 jam 45 mnt.
    await user.click(screen.getByRole('button', { name: 'Ubah sesi Refactor API' }));
    const end = await screen.findByLabelText('Jam selesai');
    await user.clear(end);
    await user.type(end, '11:00');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Jam selesai tidak boleh di masa depan.')).toBeInTheDocument();
    await user.clear(end);
    await user.type(end, '08:45');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await db.rows('activity_sessions').get(morning.id)).toMatchObject({
        ended_at: '2026-12-09T01:45:00.000Z',
        active_seconds: 6300,
      }),
    );
    expect(await screen.findByText('Sesi diperbarui.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('region', { name: /Hari ini/ })).toHaveTextContent(
        'Total 1 jam 45 mnt',
      ),
    );

    await user.click(screen.getByRole('button', { name: 'Ubah sesi Baca jurnal' }));
    await user.click(await screen.findByRole('button', { name: 'Hapus sesi' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Hapus sesi ini?' });
    await user.click(within(confirm).getByRole('button', { name: 'Hapus sesi' }));
    await waitFor(async () =>
      expect((await db.rows('activity_sessions').get(yesterday.id))?.deleted_at).not.toBeNull(),
    );
    await waitFor(() => expect(screen.queryByRole('region', { name: /Kemarin/ })).toBeNull());
  }, 20_000);

  it('menolak catatan manual di masa depan lalu menyimpan yang valid', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=log');
    const { coding } = await seedTypes(db);

    await user.click(await screen.findByRole('button', { name: 'Catat manual' }));
    const sheet = await screen.findByRole('dialog', { name: 'Catat manual' });
    await user.selectOptions(within(sheet).getByLabelText('Jenis aktivitas'), coding.id);
    const date = within(sheet).getByLabelText('Tanggal');
    const start = within(sheet).getByLabelText('Jam mulai');
    const duration = within(sheet).getByLabelText('Durasi (menit)');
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
  it('menambah jenis aktivitas; target per jenis ada di Perkembangan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/settings/productivity');
    await seedTypes(db);

    expect(await screen.findByRole('heading', { name: 'Produktif', level: 1 })).toBeInTheDocument();
    await user.type(await screen.findByLabelText('Jenis baru'), 'Desain UI');
    await user.click(screen.getByRole('button', { name: 'Tambah jenis' }));
    await waitFor(async () =>
      expect(
        (await db.rows('activity_types').toArray()).find((x) => x.name === 'Desain UI'),
      ).toMatchObject({ slug: 'desain-ui', weight: 1, is_productive: true, position: 2 }),
    );

    expect(screen.queryByRole('button', { name: 'Tambah target' })).toBeNull();
    await router.navigate('/settings/coach');
    await user.click(await screen.findByRole('button', { name: 'Tambah target' }));
    await waitFor(async () => expect(await db.rows('goals').count()).toBe(1));
    const [goal] = await db.rows('goals').toArray();
    expect(goal).toMatchObject({ is_active: true });
    expect(goal?.deleted_at).toBeNull();
  }, 20_000);
});
