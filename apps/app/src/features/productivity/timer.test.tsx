import { newId, type RowOf } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { createPlatform, type PlannedNotification } from '@lazy-breaker/platform';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { createBoard, createCard } from './lib/board-actions';
import { useTaskViewStore } from './lib/task-view-store';
import { useTimerStore } from './lib/timer-store';

// Rabu, 9 Des 2026 pukul 10:00 WIB.
const NOW = new Date('2026-12-09T10:00:00+07:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  useTimerStore.setState({ local: {}, startRequest: null, finishOpen: false, breaks: false });
  useTaskViewStore.setState({ show: 'list', boards: {} });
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

/** Mulai tanpa tugas dari panel timer: tulis yang dikerjakan, pilih jenisnya, lalu Mulai. */
async function quickStart(user: ReturnType<typeof userEvent.setup>, type: string, note: string) {
  await user.click(await screen.findByRole('button', { name: 'Mulai fokus' }));
  const sheet = await screen.findByRole('dialog', { name: 'Mulai fokus' });
  await user.type(within(sheet).getByLabelText('Sedang mengerjakan apa?'), note);
  await user.click(within(sheet).getByRole('radio', { name: type }));
  await user.click(within(sheet).getByRole('button', { name: 'Mulai' }));
}

const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

async function seedFinished(
  db: LazyBreakerDb,
  input: { typeId: string; start: string; end: string; note: string | null },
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

describe('timer di tab Tugas', () => {
  it('mulai tanpa tugas, jeda, lanjut, lalu selesai dengan catatan dan nilai fokus', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=log');
    const { coding, study } = await seedTypes(db);

    await quickStart(user, 'Ngoding', 'Bab 3');
    const panel = await screen.findByRole('region', { name: 'Sedang dikerjakan Bab 3' });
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
    // Panelnya menggantikan tombol mulai, dan bilah di atas halaman tidak mengulang timer yang sama.
    expect(screen.queryByRole('button', { name: 'Mulai fokus' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Timer berjalan' })).toBeNull();

    // 10 menit kerja, jeda 5 menit, lanjut, 15 menit kerja lagi.
    vi.setSystemTime(later(10));
    await user.click(within(panel).getByRole('button', { name: 'Jeda' }));
    expect(await within(panel).findByText('Dijeda')).toBeInTheDocument();
    vi.setSystemTime(later(15));
    await user.click(within(panel).getByRole('button', { name: 'Lanjut' }));
    await waitFor(async () => expect((await sessions(db))[0]?.paused_seconds).toBe(300));

    vi.setSystemTime(later(30));
    await user.click(within(panel).getByRole('button', { name: 'Selesai' }));
    const sheet = await screen.findByRole('dialog', { name: /^Dikerjakan selama 25\smnt$/ });
    await user.selectOptions(within(sheet).getByLabelText('Jenis'), study.id);
    const note = within(sheet).getByLabelText('Tadi mengerjakan apa?');
    expect(note).toHaveValue('Bab 3');
    await user.clear(note);
    await user.type(note, 'Bab 3 beres');
    // Nilai yang salah tekan bisa dikosongkan lagi dengan menekannya sekali lagi.
    await user.click(within(sheet).getByRole('radio', { name: '2' }));
    await user.click(within(sheet).getByRole('radio', { name: '2' }));
    expect(within(sheet).getByRole('radio', { name: '2' })).not.toBeChecked();
    await user.click(within(sheet).getByRole('radio', { name: '4' }));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));

    await waitFor(async () =>
      expect((await sessions(db))[0]).toMatchObject({
        activity_type_id: study.id,
        ended_at: later(30).toISOString(),
        paused_seconds: 300,
        active_seconds: 1500,
        note: 'Bab 3 beres',
        focus_rating: 4,
      }),
    );
    // Yang baru selesai terhitung di layar yang sama, dan jenis yang terakhir dipakai sudah terpilih.
    const today = await screen.findByRole('region', { name: 'Fokus hari ini' });
    expect(await within(today).findByText('Bab 3 beres')).toBeInTheDocument();
    expect(within(today).getByRole('link', { name: 'Lihat catatan waktu' })).toHaveAttribute(
      'href',
      '/focus/log',
    );
    await user.click(screen.getByRole('button', { name: 'Mulai fokus' }));
    expect(await screen.findByRole('radio', { name: 'Belajar' })).toBeChecked();
  }, 20_000);

  it('melanjutkan catatan saat timer lain berjalan: yang berjalan disimpan dulu', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus?view=log');
    const { coding, study } = await seedTypes(db);
    const earlier = await seedFinished(db, {
      typeId: study.id,
      start: '2026-12-09T07:00:00+07:00',
      end: '2026-12-09T08:00:00+07:00',
      note: 'Latihan soal',
    });

    await quickStart(user, 'Ngoding', 'Fitur login');
    await screen.findByRole('region', { name: 'Sedang dikerjakan Fitur login' });
    vi.setSystemTime(later(20));

    await router.navigate('/focus/log');
    await user.click(await screen.findByRole('button', { name: 'Lanjutkan Latihan soal' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Selesaikan yang tadi dulu?' });
    expect(dialog).toHaveTextContent('"Fitur login" masih berjalan');
    await user.click(within(dialog).getByRole('button', { name: 'Simpan, lalu mulai' }));

    await waitFor(async () => expect(await sessions(db)).toHaveLength(3));
    const all = await sessions(db);
    const first = all.find((s) => s.activity_type_id === coding.id) as RowOf<'activity_sessions'>;
    const resumed = all.find(
      (s) => s.id !== earlier.id && s.activity_type_id === study.id,
    ) as RowOf<'activity_sessions'>;
    expect(first).toMatchObject({ ended_at: resumed.started_at, active_seconds: 1200 });
    expect(resumed).toMatchObject({ ended_at: null, note: 'Latihan soal' });
  }, 20_000);

  it('di halaman lain timernya tetap terlihat, bernama, dan bisa diselesaikan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus?view=log');
    await seedTypes(db);
    await quickStart(user, 'Ngoding', 'Fitur login');
    await screen.findByRole('region', { name: 'Sedang dikerjakan Fitur login' });

    await router.navigate('/');
    const bar = await screen.findByRole('region', { name: 'Timer berjalan' });
    await user.click(within(bar).getByRole('button', { name: 'Jeda' }));
    expect(await within(bar).findByText('Dijeda')).toBeInTheDocument();
    expect(within(bar).getByRole('link', { name: /Fitur login/ })).toHaveAttribute(
      'href',
      '/focus?view=boards',
    );
    await user.click(within(bar).getByRole('button', { name: 'Selesai: Fitur login' }));
    await user.click(await screen.findByRole('button', { name: 'Simpan' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Timer berjalan' })).toBeNull(),
    );
  }, 20_000);
});

describe('timer dari sebuah tugas (About #243)', () => {
  async function seedCard(db: LazyBreakerDb, typeId: string) {
    const repos = {
      boards: createRepository(db, 'boards', deps()),
      columns: createRepository(db, 'board_columns', deps()),
      cards: createRepository(db, 'cards', deps()),
    };
    const board = await createBoard(repos, { title: 'Kuliah', spaceId: TEST_SPACE, existing: [] }, [
      'Akan Dikerjakan',
      'Sedang Dikerjakan',
      'Selesai',
    ]);
    const columns = (await db.rows('board_columns').toArray()).sort(
      (a, b) => a.position - b.position,
    );
    const [todo, doing, done] = columns as [
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
      RowOf<'board_columns'>,
    ];
    const card = await createCard(repos, todo, 'Laporan', [], NOW);
    await repos.cards.update(card.id, { activity_type_id: typeId });
    vi.setSystemTime(later(1));
    return { board, todo, doing, done, card };
  }

  it('▶ di papan memindahkan tugasnya ke Sedang Dikerjakan, dan Selesai bisa menuntaskannya', async () => {
    const user = userEvent.setup();
    useTaskViewStore.setState({ show: 'board' });
    const { db } = await renderApp('/focus?view=boards');
    const { coding } = await seedTypes(db);
    const { doing, done, card } = await seedCard(db, coding.id);

    await user.click(await screen.findByRole('button', { name: 'Mulai fokus: Laporan' }));
    const panel = await screen.findByRole('region', { name: 'Sedang dikerjakan Laporan' });
    const column = screen.getByRole('region', { name: 'Sedang Dikerjakan' });
    expect(await within(column).findByText('Timer sedang berjalan')).toBeInTheDocument();
    expect(await db.rows('cards').get(card.id)).toMatchObject({ column_id: doing.id });

    vi.setSystemTime(later(26));
    await user.click(within(panel).getByRole('button', { name: 'Selesai' }));
    const sheet = await screen.findByRole('dialog', { name: /^Dikerjakan selama 25\smnt$/ });
    expect(within(sheet).getByRole('radio', { name: 'Belum' })).toBeChecked();
    await user.click(within(sheet).getByRole('radio', { name: 'Sudah selesai' }));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await db.rows('cards').get(card.id)).toMatchObject({
        column_id: done.id,
        completed_at: later(26).toISOString(),
      }),
    );
    expect((await sessions(db))[0]).toMatchObject({ card_id: card.id, active_seconds: 1500 });
  }, 20_000);

  it('▶ juga ada di daftar; yang belum selesai tetap di Sedang Dikerjakan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=boards');
    const { coding } = await seedTypes(db);
    const { doing, card } = await seedCard(db, coding.id);
    const mine = await screen.findByRole('region', { name: 'Tugasku' });
    await user.click(await within(mine).findByRole('button', { name: 'Mulai fokus: Laporan' }));
    expect(await within(mine).findByText('Timer sedang berjalan')).toBeInTheDocument();
    expect(within(mine).queryByRole('button', { name: 'Mulai fokus: Laporan' })).toBeNull();

    vi.setSystemTime(later(11));
    await user.click(await screen.findByRole('button', { name: 'Selesai' }));
    await user.click(await screen.findByRole('button', { name: 'Simpan' }));
    await waitFor(async () => expect((await sessions(db))[0]?.ended_at).not.toBeNull());
    expect(await db.rows('cards').get(card.id)).toMatchObject({
      column_id: doing.id,
      completed_at: null,
    });
  }, 20_000);
});

describe('catatan waktu', () => {
  it('hari ini dan hari terakhir terbuka, yang lebih lama satu baris per hari', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/log');
    const { coding, study } = await seedTypes(db);
    await seedFinished(db, {
      typeId: coding.id,
      start: '2026-12-09T07:00:00+07:00',
      end: '2026-12-09T08:00:00+07:00',
      note: 'Refactor API',
    });
    await seedFinished(db, {
      typeId: study.id,
      start: '2026-12-08T19:00:00+07:00',
      end: '2026-12-08T19:30:00+07:00',
      note: null,
    });
    await seedFinished(db, {
      typeId: study.id,
      start: '2026-12-05T19:00:00+07:00',
      end: '2026-12-05T20:15:00+07:00',
      note: 'Latihan soal',
    });

    const today = await screen.findByRole('region', { name: 'Hari ini' });
    expect(within(today).getByRole('listitem')).toHaveTextContent(
      /^07[.:]00Refactor APINgoding1\sjam$/,
    );
    // Tanpa catatan, namanya jenisnya, dan jenis itu tidak ditulis dua kali.
    const yesterday = screen.getByRole('region', { name: 'Kemarin' });
    expect(within(yesterday).getByRole('listitem')).toHaveTextContent(/^19[.:]00Belajar30\smnt$/);

    const older = screen.getByRole('region', { name: 'Hari sebelumnya' });
    expect(within(older).queryByText('Latihan soal')).toBeNull();
    await user.click(within(older).getByRole('button', { name: /5 Des 1\sjam\s15\smnt$/ }));
    expect(within(older).getByRole('button', { name: 'Ubah Latihan soal' })).toBeInTheDocument();
  }, 20_000);

  it('mengubah jam menolak yang belum lewat; menghapus bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/log');
    const { coding } = await seedTypes(db);
    const morning = await seedFinished(db, {
      typeId: coding.id,
      start: '2026-12-09T07:00:00+07:00',
      end: '2026-12-09T08:00:00+07:00',
      note: 'Refactor API',
    });

    await user.click(await screen.findByRole('button', { name: 'Ubah Refactor API' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ubah catatan waktu' });
    const end = within(sheet).getByLabelText('Jam selesai');
    await user.clear(end);
    await user.type(end, '11:00');
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    expect(await within(sheet).findByText('Jam selesainya belum lewat.')).toBeInTheDocument();
    await user.clear(end);
    await user.type(end, '08:45');
    expect(within(sheet).getByText('Dikerjakan 1 jam 45 mnt')).toBeInTheDocument();
    vi.setSystemTime(later(1));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await db.rows('activity_sessions').get(morning.id)).toMatchObject({
        ended_at: '2026-12-09T01:45:00.000Z',
        active_seconds: 6300,
      }),
    );
    expect(await screen.findByText('Catatan waktu diubah')).toBeInTheDocument();
    const today = await screen.findByRole('region', { name: 'Hari ini' });
    await waitFor(() => expect(today).toHaveTextContent(/1\sjam 45\smnt/));

    vi.setSystemTime(later(2));
    await user.click(within(today).getByRole('button', { name: 'Ubah Refactor API' }));
    await user.click(await screen.findByRole('button', { name: 'Hapus' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Hapus catatan waktu ini?' });
    await user.click(within(confirm).getByRole('button', { name: 'Hapus' }));
    expect(await screen.findByText('"Refactor API" dihapus')).toBeInTheDocument();
    await waitFor(async () => expect(await sessions(db)).toHaveLength(0));
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await sessions(db)).toHaveLength(1));
  }, 20_000);

  it('catat manual: terisi setengah jam terakhir, dan jam yang salah ditolak dengan alasannya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus/log');
    const { coding } = await seedTypes(db);

    await user.click(await screen.findByRole('button', { name: 'Catat manual' }));
    const sheet = await screen.findByRole('dialog', { name: 'Catat manual' });
    const start = within(sheet).getByLabelText('Jam mulai');
    const end = within(sheet).getByLabelText('Jam selesai');
    expect(within(sheet).getByLabelText('Tanggal')).toHaveValue('2026-12-09');
    expect(start).toHaveValue('09:30');
    expect(end).toHaveValue('10:00');
    expect(within(sheet).getByText('30 mnt')).toBeInTheDocument();

    await user.type(within(sheet).getByLabelText('Tadi mengerjakan apa?'), 'Rapat klien');
    await user.selectOptions(within(sheet).getByLabelText('Jenis'), coding.id);
    const save = within(sheet).getByRole('button', { name: 'Simpan' });
    await user.clear(end);
    await user.type(end, '10:30');
    await user.click(save);
    expect(await within(sheet).findByText('Jam selesainya belum lewat.')).toBeInTheDocument();
    await user.clear(end);
    await user.type(end, '09:30');
    await user.click(save);
    expect(
      await within(sheet).findByText('Jam selesai harus setelah jam mulai.'),
    ).toBeInTheDocument();

    await user.clear(start);
    await user.type(start, '08:00');
    await user.clear(end);
    await user.type(end, '09:00');
    await user.click(save);
    expect(await screen.findByText('"Rapat klien" dicatat, 1 jam')).toBeInTheDocument();
    const [saved] = await sessions(db);
    expect(saved).toMatchObject({
      source: 'manual',
      activity_type_id: coding.id,
      space_id: TEST_SPACE,
      started_at: '2026-12-09T01:00:00.000Z',
      ended_at: '2026-12-09T02:00:00.000Z',
      active_seconds: 3600,
      note: 'Rapat klien',
    });
    const today = await screen.findByRole('region', { name: 'Hari ini' });
    expect(within(today).getByRole('listitem')).toHaveTextContent('Ngoding, dicatat manual');
  }, 20_000);
});

describe('pengingat istirahat', () => {
  function platformWithPlans() {
    const platform = createPlatform('android');
    const plans: PlannedNotification[][] = [];
    Object.assign(platform.notifications, {
      setup: vi.fn().mockResolvedValue(undefined),
      checkPermission: vi.fn().mockResolvedValue('granted'),
      checkExactAlarm: vi.fn().mockResolvedValue('granted'),
      replacePlan: vi.fn((items: PlannedNotification[]) => {
        plans.push(items);
        return Promise.resolve();
      }),
      onAction: () => () => undefined,
    });
    const breaks = () => plans.at(-1)?.filter((p) => p.data.key?.startsWith('focus:')) ?? [];
    return { platform, breaks };
  }

  it('masuk rencana notifikasi, hilang saat dijeda, dan istirahat tidak ikut terhitung', async () => {
    const user = userEvent.setup();
    const { platform, breaks } = platformWithPlans();
    const { db, router } = await renderApp('/focus?view=log', { platform });
    await seedTypes(db);

    useTimerStore.setState({ breaks: true });
    await quickStart(user, 'Ngoding', 'Bab 3');
    const panel = await screen.findByRole('region', { name: 'Sedang dikerjakan Bab 3' });
    expect(panel).toHaveTextContent(/istirahat 25\smnt lagi/);
    await waitFor(() => expect(breaks().length).toBeGreaterThan(2), { timeout: 6000 });
    expect(breaks().slice(0, 2)).toMatchObject([
      { title: 'Waktunya istirahat', at: later(25).toISOString(), channel: 'jadwal', actions: [] },
      { title: 'Istirahat selesai', at: later(30).toISOString() },
    ]);

    // Dua menit setelah istirahat dimulai: jamnya berhenti di 25 menit.
    vi.setSystemTime(later(27));
    await waitFor(() => expect(panel).toHaveTextContent('Istirahat'), { timeout: 3000 });
    expect(panel).toHaveTextContent('25:00');
    await router.navigate('/');
    const bar = await screen.findByRole('region', { name: 'Timer berjalan' });
    expect(bar).toHaveTextContent(/Istirahat, lanjut 3\smnt lagi/);

    await user.click(within(bar).getByRole('button', { name: 'Jeda' }));
    await waitFor(() => expect(breaks()).toHaveLength(0), { timeout: 6000 });
  }, 30_000);

  it('diam selama istirahat tidak ditanyakan, diam saat fokus tetap ditanyakan', async () => {
    const { db, idle } = await renderApp('/');
    const { coding } = await seedTypes(db);
    await createRepository(db, 'activity_sessions', deps()).create({
      space_id: TEST_SPACE,
      device_id: null,
      activity_type_id: coding.id,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'pomodoro',
      started_at: later(-30).toISOString(),
      ended_at: null,
      paused_seconds: 0,
      active_seconds: null,
      note: null,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    });
    await screen.findByRole('region', { name: 'Timer berjalan' });

    // Istirahat 09.55–10.00 dihabiskan tanpa menyentuh perangkat, lalu kembali pukul 10.01.
    vi.setSystemTime(later(1));
    idle.setLastInput(later(-6).getTime());
    idle.activity();
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    vi.setSystemTime(later(12));
    idle.setLastInput(later(2).getTime());
    idle.activity();
    const dialog = await screen.findByRole('alertdialog', { name: 'Tadi sempat berhenti?' });
    expect(dialog).toHaveTextContent('sekitar 10 menit');
  }, 20_000);
});

describe('Fokus dan jenis kegiatan di Pengaturan Produktif (About #234)', () => {
  const types = async (db: LazyBreakerDb) => db.rows('activity_types').toArray();
  const form = (name: string) => screen.findByRole('dialog', { name });

  it('jenis baru diperiksa namanya, dan besar hitungannya diberi contoh', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/productivity');
    await seedTypes(db);
    await screen.findByRole('button', { name: 'Ngoding' });
    await user.click(screen.getByRole('button', { name: 'Tambah' }));
    const sheet = await form('Jenis baru');
    const name = within(sheet).getByLabelText('Nama');
    const save = within(sheet).getByRole('button', { name: 'Simpan' });
    await user.click(save);
    expect(name).toHaveAccessibleDescription('Isi nama jenisnya.');
    await user.type(name, 'ngoding');
    await user.click(save);
    expect(name).toHaveAccessibleDescription('Sudah ada jenis dengan nama ini.');

    await user.clear(name);
    await user.type(name, 'Desain UI');
    await user.selectOptions(within(sheet).getByLabelText('Dihitung untuk target'), 'Setengah');
    expect(within(sheet).getByText(/^1 jam dihitung 30\smnt\.$/)).toBeVisible();
    await user.click(save);
    await waitFor(async () =>
      expect((await types(db)).find((x) => x.name === 'Desain UI')).toMatchObject({
        slug: 'desain-ui',
        weight: 0.5,
        is_productive: true,
        position: 2,
      }),
    );
    expect(
      (await screen.findByRole('button', { name: 'Desain UI' })).closest('li'),
    ).toHaveTextContent('Dihitung 50%');
  });

  it('"Tidak dihitung" tetap menyimpan bobotnya; jenis yang dihapus bisa dibuat lagi', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/productivity');
    const { study } = await seedTypes(db);
    await user.click(await screen.findByRole('button', { name: 'Belajar' }));
    let sheet = await form('Ubah jenis');
    await user.selectOptions(
      within(sheet).getByLabelText('Dihitung untuk target'),
      'Tidak dihitung',
    );
    vi.setSystemTime(later(1));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect((await types(db)).find((x) => x.id === study.id)).toMatchObject({
        is_productive: false,
        weight: 1,
      }),
    );

    await user.click(await screen.findByRole('button', { name: 'Belajar' }));
    sheet = await form('Ubah jenis');
    vi.setSystemTime(later(2));
    await user.click(within(sheet).getByRole('button', { name: 'Hapus' }));
    expect(await screen.findByText('"Belajar" dihapus')).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Belajar' })).toBeNull());

    // Server masih menyimpan baris lamanya dan menolak penanda yang sama.
    await user.click(screen.getByRole('button', { name: 'Tambah' }));
    sheet = await form('Jenis baru');
    await user.type(within(sheet).getByLabelText('Nama'), 'Belajar');
    vi.setSystemTime(later(3));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect((await types(db)).filter((x) => x.name === 'Belajar').map((x) => x.slug)).toEqual(
        expect.arrayContaining(['belajar', 'belajar-2']),
      ),
    );
  });

  it('"Membaca" tidak bisa dihapus karena dipakai mencatat waktu membaca', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/productivity');
    await createRepository(db, 'activity_types', deps()).create({
      slug: 'membaca',
      name: 'Membaca',
      icon: 'book-open',
      color: '#2563eb',
      is_productive: true,
      weight: 1,
      position: 0,
    });
    await user.click(await screen.findByRole('button', { name: 'Membaca' }));
    const sheet = await form('Ubah jenis');
    expect(within(sheet).getByText(/tidak bisa dihapus/)).toBeVisible();
    expect(within(sheet).queryByRole('button', { name: 'Hapus' })).toBeNull();
  });

  it('lama fokus, kunci selama fokus, dan waktu papan tulis tersimpan saat dipilih', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/settings/productivity');
    await seedTypes(db);
    const focus = await screen.findByRole('region', { name: 'Fokus' });
    await user.selectOptions(
      within(focus).getByLabelText('Lama fokus dan istirahat'),
      within(focus).getByRole('option', { name: /^50\smnt, istirahat 10\smnt$/ }),
    );
    await user.click(within(focus).getByRole('switch', { name: 'Kunci aplikasi selama fokus' }));
    await user.selectOptions(
      within(focus).getByLabelText('Waktu di papan tulis dicatat sebagai'),
      await within(focus).findByRole('option', { name: 'Belajar' }),
    );
    const saved = async () => (await db.rows('user_settings').get(TEST_USER))?.productivity;
    await waitFor(async () =>
      expect(await saved()).toMatchObject({
        pomodoro: { focus: 50, shortBreak: 10, longBreak: 20, every: 3 },
        focusLockDuringSession: false,
        workspaceCountsAs: 'belajar',
      }),
    );

    await router.navigate('/settings/coach');
    await user.selectOptions(await screen.findByLabelText('Target fokus tiap hari'), '240');
    await waitFor(async () => expect(await saved()).toMatchObject({ dailyTargetMinutes: 240 }));
  }, 20_000);
});
