import type { RowOf } from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_USER } from '@/test/render-app';

const TS = '2026-12-01T00:00:00.000Z';
// Senin, 7 Des 2026 pukul 07:12 WIB.
const NOW = new Date('2026-12-07T07:12:00+07:00');
let seq = 0;

beforeEach(() => {
  // Hanya Date yang dipalsukan: timer asli tetap dipakai Dexie & testing-library.
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
});

function eventRow(overrides: Partial<RowOf<'events'>> = {}): RowOf<'events'> {
  seq += 1;
  return {
    id: `0193a3b0-0000-7000-8000-${String(seq).padStart(12, '0')}`,
    user_id: TEST_USER,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    kind: 'routine',
    title: 'Kuliah',
    description: null,
    category: 'kuliah',
    color: null,
    icon: null,
    timezone: 'Asia/Jakarta',
    start_date: '2026-12-07',
    start_time: '07:00:00',
    duration_minutes: 120,
    all_day: false,
    rrule: 'FREQ=WEEKLY;BYDAY=MO',
    until_date: null,
    anchor_event_id: null,
    anchor_offset_minutes: null,
    chain_order: null,
    priority: 3,
    guard_mode: 'focus',
    reminder_offsets: [10],
    location: null,
    is_active: true,
    ...overrides,
  };
}

async function setLocation(db: LazyBreakerDb) {
  const profile = await db.rows('profiles').get(TEST_USER);
  if (!profile) throw new Error('profil belum ada');
  await db.rows('profiles').put({ ...profile, latitude: -6.1754, longitude: 106.8272 });
}

async function liveEvents(db: LazyBreakerDb) {
  return (await db.rows('events').toArray()).filter((e) => e.deleted_at === null);
}

/** Dialog yang dibiarkan terbuka mengunci `body`, jadi tes sesudahnya ikut gagal. */
async function closeDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('Hari Ini', () => {
  it('linimasa: yang sedang berjalan, sholat sebaris, dan check-in tersimpan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await setLocation(db);
    const kuliah = eventRow();
    await db
      .rows('events')
      .bulkPut([kuliah, eventRow({ title: 'Praktikum', start_time: '10:00:00' })]);

    const panel = await screen.findByRole('region', { name: 'Sekarang Kuliah' });
    expect(within(panel).getByText(/^Sampai 09[.:]00, sisa 1 jam 48 mnt$/)).toBeInTheDocument();
    // Dzuhur Jakarta 7 Des ±11:47 ada di baris sholat, bukan di daftar kegiatan.
    const next = screen.getByRole('region', { name: 'Berikutnya' });
    const prayers = await within(next).findByRole('list', { name: 'Waktu sholat' });
    expect(within(prayers).getByText('Dzuhur')).toBeInTheDocument();

    const more = () => within(panel).findByRole('button', { name: 'Pilihan lain untuk Kuliah' });
    await user.click(await more());
    await user.click(await screen.findByRole('menuitem', { name: 'Tandai selesai' }));
    await waitFor(async () => {
      const rows = await db.rows('checkins').toArray();
      expect(rows).toEqual([
        expect.objectContaining({
          source: 'event',
          event_id: kuliah.id,
          occurrence_date: '2026-12-07',
          status: 'done',
        }),
      ]);
    });
    expect(await within(panel).findByText('Ditandai selesai')).toBeInTheDocument();
    await user.click(await more());
    expect(await screen.findByRole('menuitem', { name: 'Urungkan' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
  });

  it('malam hari: jadwal besok ikut tampil, tidur besok tidak', async () => {
    vi.setSystemTime(new Date('2026-12-07T21:00:00+07:00'));
    const { db } = await renderApp('/');
    const daily = { rrule: 'FREQ=DAILY' };
    await db
      .rows('events')
      .bulkPut([
        eventRow({ ...daily, title: 'Lab 2', start_time: '08:00:00' }),
        eventRow({ ...daily, title: 'Tidur', kind: 'sleep', start_time: '22:30:00' }),
      ]);
    const next = await screen.findByRole('region', { name: 'Berikutnya' });
    expect(await within(next).findByRole('link', { name: 'Lab 2' })).toBeInTheDocument();
    expect(within(next).getByText(/^Besok/)).toBeInTheDocument();
    expect(within(next).getAllByText('Tidur')).toHaveLength(1);
  });

  it('di web tidak mengaku mengunci aplikasi atau menyenyapkan HP', async () => {
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow({ guard_mode: 'focus' }));
    const panel = await screen.findByRole('region', { name: 'Sekarang Kuliah' });
    expect(await within(panel).findByText(/^Sampai/)).toBeVisible();
    expect(within(panel).queryByText(/Mengunci aplikasi|HP senyap|HP bergetar/)).toBeNull();
  });

  it('membuka jadwal dari Hari Ini lalu Kembali: pulang ke Hari Ini, juga setelah mengubahnya', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/');
    await db.rows('events').put(eventRow({ title: 'Praktikum', start_time: '10:00:00' }));
    const next = await screen.findByRole('region', { name: 'Berikutnya' });
    await user.click(await within(next).findByRole('link', { name: 'Praktikum' }));
    await user.click(await screen.findByRole('link', { name: 'Ubah' }));
    await user.click(await screen.findByRole('link', { name: 'Kembali' }));
    await user.click(await screen.findByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('region', { name: 'Berikutnya' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('tombol cepat "Jadwal": disimpan lalu pulang ke Hari Ini, bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/');
    await user.click(await screen.findByRole('link', { name: 'Tambah jadwal' }));
    // Jam yang ditawarkan belum lewat, dan jam selesainya sudah terisi.
    expect(await screen.findByLabelText('Jam mulai')).toHaveValue('07:30');
    expect(screen.getByLabelText('Jam selesai')).toHaveValue('08:30');
    expect(screen.getByLabelText('Tanggal')).toHaveValue('2026-12-07');
    await user.type(screen.getByLabelText('Nama jadwal'), 'Beli buku');
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByText('Ditambahkan ke hari ini')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(await screen.findByRole('link', { name: 'Beli buku' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await liveEvents(db)).toHaveLength(0));
  });

  it('formulir jam tidur dari "Jadwal baru": Kembali ke formulirnya, lalu ke Hari Ini', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/');
    await user.click(await screen.findByRole('link', { name: 'Tambah jadwal' }));
    await user.click(await screen.findByRole('link', { name: 'Jam tidur' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Jam tidur' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Jadwal baru' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('waktu luang: menyebut sampai kapan dan yang berikutnya; "Catat waktu" membuka timer', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow({ title: 'Praktikum', start_time: '10:00:00' }));

    const panel = await screen.findByRole('region', { name: 'Sekarang Waktu luang' });
    expect(within(panel).getByText(/^Sampai 10[.:]00, sisa 2 jam 48 mnt$/)).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /^Pilihan lain/ })).toBeNull();
    const next = screen.getByRole('region', { name: 'Berikutnya' });
    expect(within(next).getByRole('listitem')).toHaveTextContent(/10[.:]00PraktikumWajib2 jam/);

    await user.click(await within(panel).findByRole('button', { name: 'Catat waktu' }));
    expect(await screen.findByRole('dialog', { name: 'Mulai fokus' })).toBeInTheDocument();
    await closeDialog(user);
  });

  it('kuliah tidak dicatat dengan sendirinya; "Catat waktu" ada di menu dan mengisi namanya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow());
    const panel = await screen.findByRole('region', { name: 'Sekarang Kuliah' });
    expect(within(panel).queryByRole('button', { name: /^Catat waktu/ })).toBeNull();
    await user.click(
      await within(panel).findByRole('button', { name: 'Pilihan lain untuk Kuliah' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Catat waktu' }));
    const sheet = await screen.findByRole('dialog', { name: 'Mulai fokus' });
    expect(within(sheet).getByDisplayValue('Kuliah')).toBeInTheDocument();
    await closeDialog(user);
  });

  it('Belajar: lingkarannya langsung mencatat tanpa lembar, lalu bisa dijeda', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('activity_types').put({
      id: crypto.randomUUID(),
      user_id: TEST_USER,
      created_at: TS,
      updated_at: TS,
      deleted_at: null,
      slug: 'belajar',
      name: 'Belajar',
      icon: 'graduation-cap',
      color: '#16a34a',
      is_productive: true,
      weight: 1,
      position: 0,
    });
    await db.rows('events').put(eventRow({ title: 'Belajar Kalkulus', category: 'belajar' }));
    const panel = await screen.findByRole('region', { name: 'Sekarang Belajar Kalkulus' });
    await user.click(
      await within(panel).findByRole('button', { name: 'Catat waktu: Belajar Kalkulus' }),
    );
    const pause = await within(panel).findByRole('button', { name: 'Jeda: Belajar Kalkulus' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(panel).getByText(/^dari 2\sjam$/)).toBeInTheDocument();
    const types = await db.rows('activity_types').toArray();
    expect(await db.rows('activity_sessions').toArray()).toEqual([
      expect.objectContaining({
        note: 'Belajar Kalkulus',
        card_id: null,
        ended_at: null,
        activity_type_id: types.find((x) => x.slug === 'belajar')?.id,
      }),
    ]);
    await user.click(pause);
    expect(
      await within(panel).findByRole('button', { name: 'Catat waktu: Belajar Kalkulus' }),
    ).toBeInTheDocument();
    expect(await db.rows('activity_sessions').count()).toBe(1);
  });

  it('di HP daftar berikutnya yang panjang dipotong empat baris dulu', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    for (let i = 0; i < 8; i += 1) {
      await db.rows('events').put(
        eventRow({
          title: `Acara ${i + 1}`,
          start_time: `${String(10 + i).padStart(2, '0')}:00:00`,
          duration_minutes: 30,
        }),
      );
    }
    const next = await screen.findByRole('region', { name: 'Berikutnya' });
    const more = await within(next).findByRole('button', { name: 'Tampilkan 4 lagi' });
    expect(within(next).getAllByRole('listitem')).toHaveLength(4);
    await user.click(more);
    expect(within(next).getAllByRole('listitem')).toHaveLength(8);
  });

  it('menanyakan sekali event Wajib yang selesai 2 jam lalu tanpa check-in', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('events').put(
      eventRow({
        title: 'Rapat pagi',
        kind: 'once',
        rrule: null,
        start_time: '04:30:00',
        duration_minutes: 30,
      }),
    );

    const ask = await screen.findByRole('region', { name: 'Sudah selesai?' });
    expect(ask).toHaveTextContent(/Rapat pagi, 04[.:]30/);
    await user.click(within(ask).getByRole('button', { name: 'Tandai Rapat pagi terlewat' }));
    await waitFor(async () => {
      expect(await db.rows('checkins').toArray()).toEqual([
        expect.objectContaining({ status: 'missed' }),
      ]);
    });
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Sudah selesai?' })).not.toBeInTheDocument(),
    );
  });

  it('yang sudah lewat dilipat; Telat dan Lewati ada di menu "…"', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db
      .rows('events')
      .put(eventRow({ title: 'Lari', start_time: '04:30:00', duration_minutes: 30 }));
    const toggle = await screen.findByRole('button', { name: '1 sudah lewat' });
    expect(screen.queryByRole('checkbox', { name: /Lari/ })).toBeNull();
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Pilihan lain untuk Lari' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Telat' }));
    await waitFor(async () =>
      expect(await db.rows('checkins').toArray()).toEqual([
        expect.objectContaining({ status: 'late' }),
      ]),
    );
    expect(await screen.findByText('Telat')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Tandai Lari selesai' })).toBeChecked();
  });

  it('lingkaran menandai selesai, sekali lagi membatalkannya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db
      .rows('events')
      .put(eventRow({ title: 'Lari', start_time: '04:30:00', duration_minutes: 30 }));
    await user.click(await screen.findByRole('button', { name: '1 sudah lewat' }));
    const circle = () => screen.getByRole('checkbox', { name: 'Tandai Lari selesai' });
    await user.click(circle());
    await waitFor(() => expect(circle()).toBeChecked());
    await user.click(circle());
    await waitFor(() => expect(circle()).not.toBeChecked());
    expect((await db.rows('checkins').toArray())[0]?.deleted_at).not.toBeNull();
  });

  it('"Tandai semua selesai" hanya menyentuh yang belum ditandai, dan bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    for (const [title, start_time] of [
      ['Lari', '04:10:00'],
      ['Mandi', '05:00:00'],
      ['Sarapan', '05:30:00'],
    ] as const) {
      await db
        .rows('events')
        .put(eventRow({ title, start_time, duration_minutes: 20, priority: 2 }));
    }
    await user.click(await screen.findByRole('button', { name: '3 sudah lewat' }));
    await user.click(screen.getByRole('button', { name: 'Pilihan lain untuk Mandi' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Lewati' }));
    const statuses = async () =>
      (await db.rows('checkins').toArray())
        .filter((c) => c.deleted_at === null)
        .map((c) => c.status)
        .sort();
    await waitFor(async () => expect(await statuses()).toEqual(['skipped']));

    await user.click(screen.getByRole('button', { name: 'Tandai semua selesai' }));
    await waitFor(async () => expect(await statuses()).toEqual(['done', 'done', 'skipped']));
    expect(await screen.findByText('2 jadwal ditandai selesai')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tandai semua selesai' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await statuses()).toEqual(['skipped']));
  });

  it('akun yang baru dibuat tidak ditanyai kejadian sebelum akun ada', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    const profile = await db.rows('profiles').get(TEST_USER);
    if (!profile) throw new Error('profil tidak ada');
    await db.rows('profiles').put({ ...profile, created_at: new Date().toISOString() });
    await db
      .rows('events')
      .put(eventRow({ title: 'Rapat pagi', start_time: '04:30:00', duration_minutes: 30 }));
    await user.click(await screen.findByRole('button', { name: '1 sudah lewat' }));
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Sudah selesai?' })).toBeNull();
  });

  it('jadwal dari zona lain (WITA) diberi label jam aslinya', async () => {
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow({ title: 'Rapat Makassar', timezone: 'Asia/Makassar' }));
    // 07:00 WITA = 06:00 WIB: tampil di zona pengguna, label menunjukkan jam asli.
    expect(await screen.findByText(/^07[.:]00 WITA$/)).toBeInTheDocument();
    expect(screen.getByText(/^Sampai 08[.:]00/)).toBeInTheDocument();
  });

  it('tanpa lokasi: mengarahkan ke pengaturan sholat, dan bisa ditutup', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow());
    const name = 'Atur lokasi agar waktu sholat muncul';
    expect(await screen.findByRole('link', { name })).toHaveAttribute('href', '/settings/prayer');
    await user.click(screen.getByRole('button', { name: 'Tutup petunjuk lokasi' }));
    await waitFor(() => expect(screen.queryByRole('link', { name })).toBeNull());
    expect((await db.rows('user_settings').get(TEST_USER))?.ui).toMatchObject({
      prayerHintDismissed: true,
    });
  });
});

describe('perangkat di zona waktu lain', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  const zone = async (db: LazyBreakerDb) => (await db.rows('profiles').get(TEST_USER))?.timezone;

  it('ditanya sekali di Hari Ini; diganti dengan satu tekan dan bisa diurungkan', async () => {
    vi.stubEnv('TZ', 'Asia/Makassar');
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    expect(
      await screen.findByText(
        'Perangkat ini memakai jam WITA, sedangkan jadwalmu memakai jam WIB.',
      ),
    ).toBeVisible();
    // `runUndoable` mengenali yang berubah dari jamnya.
    vi.setSystemTime(new Date(NOW.getTime() + 1000));
    await user.click(screen.getByRole('button', { name: 'Ganti ke WITA' }));
    await waitFor(async () => expect(await zone(db)).toBe('Asia/Makassar'));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Tetap WIB' })).toBeNull());
    vi.setSystemTime(new Date(NOW.getTime() + 2000));
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect(await zone(db)).toBe('Asia/Jakarta'));
  });

  it('yang memilih tetap tidak ditanya lagi', async () => {
    vi.stubEnv('TZ', 'Asia/Makassar');
    const first = await renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Tetap WIB' }));
    expect(screen.queryByText(/Perangkat ini memakai jam/)).toBeNull();
    expect(await zone(first.db)).toBe('Asia/Jakarta');
    first.unmount();

    await renderApp('/');
    await screen.findByRole('heading', { level: 1, name: /^Hari Ini/ });
    await screen.findByRole('region', { name: 'Mulai dari sini' });
    expect(screen.queryByText(/Perangkat ini memakai jam/)).toBeNull();
  });
});

describe('Membuat jadwal', () => {
  it('kategori Kuliah = Wajib + Fokus; "Setiap minggu" memakai hari tanggalnya', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/schedule/new');
    await user.type(await screen.findByLabelText('Nama jadwal'), 'Kuliah Algoritma');
    await user.selectOptions(screen.getByLabelText('Kategori'), 'Kuliah');
    await user.selectOptions(screen.getByLabelText('Berulang'), 'Setiap minggu');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(async () => expect(await liveEvents(db)).toHaveLength(1));
    const [row] = await liveEvents(db);
    expect(row).toMatchObject({
      kind: 'routine',
      title: 'Kuliah Algoritma',
      rrule: 'FREQ=WEEKLY;BYDAY=MO',
      priority: 3,
      guard_mode: 'focus',
      start_date: '2026-12-07',
    });
    // Pulangnya ke kalender, dan jadwalnya terlihat di sana.
    await waitFor(() => expect(router.state.location.pathname).toBe('/focus'));
    expect(await screen.findByRole('link', { name: 'Kuliah Algoritma' })).toBeInTheDocument();
  });

  it('belum punya jadwal: contoh yang diketuk mengisi formulirnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus');
    const first = await screen.findByRole('region', { name: 'Buat jadwal pertamamu' });
    expect(screen.queryByRole('link', { name: 'Tambah jadwal' })).toBeNull();
    await user.click(within(first).getByRole('link', { name: 'Kuliah' }));
    expect(await screen.findByLabelText('Nama jadwal')).toHaveValue('Kuliah');
    const days = screen.getByRole('group', { name: 'Pada hari' });
    expect(within(days).getByRole('checkbox', { name: 'Sen' })).toBeChecked();
    expect(within(days).getByRole('checkbox', { name: 'Rab' })).toBeChecked();
    expect(within(days).getByRole('checkbox', { name: 'Kam' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await liveEvents(db)).toEqual([
        expect.objectContaining({
          kind: 'routine',
          start_time: '08:00',
          duration_minutes: 100,
          rrule: 'FREQ=WEEKLY;BYDAY=MO,WE',
        }),
      ]),
    );
  });

  it('jadwal ditambah saat melihat hari lain: tanggalnya hari itu, pulangnya ke hari itu', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus?show=agenda&day=2026-12-09');
    await db.rows('events').put(eventRow());
    await user.click(await screen.findByRole('link', { name: 'Tambah jadwal' }));
    expect(await screen.findByLabelText('Tanggal')).toHaveValue('2026-12-09');
    await user.type(screen.getByLabelText('Nama jadwal'), 'Dokter gigi');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Ditambahkan ke Rabu, 9 Des')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?show=agenda&day=2026-12-09');
  });

  it('tanpa nama: Simpan tetap bisa ditekan, lalu menunjuk isian yang kurang', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule/new');
    const name = await screen.findByLabelText('Nama jadwal');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Isi nama jadwalnya.')).toBeVisible();
    expect(name).toHaveFocus();
    expect(await liveEvents(db)).toHaveLength(0);
  });

  it('bentrok berat (Wajib × Wajib) hanya bisa disimpan dengan konfirmasi', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule/new?category=kuliah');
    await db
      .rows('events')
      .put(eventRow({ title: 'Praktikum', start_time: '08:00:00', duration_minutes: 60 }));
    expect(screen.queryByText(/Keduanya wajib/)).toBeNull();
    await user.type(await screen.findByLabelText('Nama jadwal'), 'Kuliah Basis Data');

    expect(await screen.findByText(/Keduanya wajib/)).toBeInTheDocument();
    expect(
      screen.getByText(
        /Kuliah Basis Data bentrok dengan Praktikum|Praktikum bentrok dengan Kuliah Basis Data/,
      ),
    ).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Simpan' });
    await user.click(save);
    expect(await screen.findByText('Centang dulu kalau memang mau disimpan.')).toBeVisible();
    expect(await liveEvents(db)).toHaveLength(1);
    await user.click(screen.getByRole('checkbox', { name: 'Tetap simpan walaupun bentrok' }));
    await user.click(save);
    await waitFor(async () => expect(await liveEvents(db)).toHaveLength(2));
  });

  it('jadwal tidur dari draf onboarding', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    const settings = await db.rows('user_settings').get(TEST_USER);
    if (!settings) throw new Error('settings belum ada');
    await db
      .rows('user_settings')
      .put({ ...settings, ui: { onboardingDraft: { sleepTime: '23:00', wakeTime: '05:30' } } });

    await user.click(await screen.findByRole('link', { name: 'Jadikan jadwal tidur' }));
    expect(await screen.findByText('Tidur 6 jam 30 mnt')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nama jadwal')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(async () =>
      expect(await liveEvents(db)).toEqual([
        expect.objectContaining({
          kind: 'sleep',
          start_time: '23:00',
          duration_minutes: 390,
          rrule: 'FREQ=DAILY',
          guard_mode: 'strict',
        }),
      ]),
    );
  });
});

describe('Jam tidur', () => {
  it('yang sudah ada diubah, bukan ditambah lagi', async () => {
    const user = userEvent.setup();
    const tidur = eventRow({
      kind: 'sleep',
      title: 'Tidur',
      category: 'tidur',
      start_time: '22:30:00',
      duration_minutes: 420,
      rrule: 'FREQ=DAILY',
      guard_mode: 'strict',
    });
    const { db, router } = await renderApp('/schedule');
    await db.rows('events').put(tidur);
    await router.navigate('/schedule/new?kind=sleep');
    expect(await screen.findByLabelText('Jam bangun')).toHaveValue('05:30');
    fireEvent.change(screen.getByLabelText('Jam tidur'), { target: { value: '23:00' } });
    // Menggeser jam tidur tidak menggeser jam bangun.
    expect(screen.getByLabelText('Jam bangun')).toHaveValue('05:30');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await user.click(await screen.findByRole('button', { name: 'Semua kejadian' }));
    await waitFor(async () =>
      expect(await liveEvents(db)).toEqual([
        expect.objectContaining({ id: tidur.id, start_time: '23:00', duration_minutes: 390 }),
      ]),
    );
  });
});

describe('Detail jadwal', () => {
  it('jadwal yang sudah tidak ada: dijelaskan, dan ada tombol ke daftar jadwal', async () => {
    const { router } = await renderApp('/schedule/0193a000-0000-7000-8000-00000000dead');
    expect(await screen.findByText('Jadwal tidak ditemukan')).toBeVisible();
    expect(screen.getByText(/Mungkin sudah dihapus/)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Lihat jadwal' }));
    await waitFor(() => {
      expect(router.state.location.search).toBe('?view=schedule');
    });
  });

  it('ditulis sebagai kalimat; alarmnya sudah terisi dan pulang ke sini lagi', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow({
      start_time: '08:00:00',
      location: 'meet.google.com/abc',
      reminder_offsets: [60, 10],
    });
    const { db } = await renderApp(`/schedule/${kuliah.id}?date=2026-12-14`);
    await db.rows('events').put(kuliah);
    expect(await screen.findByText(/^08[.:]00 sampai 10[.:]00$/)).toBeVisible();
    expect(screen.getByText('Senin, 14 Desember')).toBeVisible();
    expect(screen.getByText('Setiap minggu: Sen')).toBeVisible();
    expect(screen.getByText('Diingatkan 1 jam sebelumnya dan 10 mnt sebelumnya')).toBeVisible();
    expect(screen.getByText('Wajib dihadiri')).toBeVisible();
    expect(screen.getByText('Game dan sosmed dikunci')).toBeVisible();
    expect(screen.getByRole('link', { name: 'meet.google.com/abc' })).toHaveAttribute(
      'href',
      'https://meet.google.com/abc',
    );
    await user.click(await screen.findByRole('link', { name: /^Pasang alarm pukul 07[.:]50$/ }));
    // Namanya mengikuti jadwalnya, dan belum ada yang diubah: pulangnya tidak ditanya apa-apa.
    expect(await screen.findByLabelText('Nama (opsional)')).toHaveAttribute(
      'placeholder',
      'Kuliah',
    );
    expect(await screen.findByText(/^Berbunyi .*07\.50, /)).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Kuliah' })).toBeVisible();
  });

  it('jadwal biasa tidak menyebut pilihan yang dibiarkan bawaannya', async () => {
    const lari = eventRow({ title: 'Lari', priority: 2, guard_mode: 'none' });
    const { db } = await renderApp(`/schedule/${lari.id}`);
    await db.rows('events').put(lari);
    expect(await screen.findByText('Diingatkan 10 mnt sebelumnya')).toBeVisible();
    expect(screen.queryByText(/dikunci|Wajib|digeser/)).toBeNull();
  });

  it('dihapus: pulang ke tempat asalnya dan bisa diurungkan', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/focus?show=agenda');
    const sekali = eventRow({ title: 'Seminar', kind: 'once', rrule: null, start_time: '10:00' });
    await db.rows('events').put(sekali);
    await user.click(await screen.findByRole('link', { name: 'Seminar' }));
    await user.click(await screen.findByRole('button', { name: 'Hapus' }));
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Hapus' }));
    await waitFor(async () => expect(await liveEvents(db)).toHaveLength(0));
    await waitFor(() => expect(router.state.location.search).toBe('?show=agenda'));
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('link', { name: 'Seminar' })).toBeInTheDocument();
  });
});

describe('Mengubah jadwal berulang', () => {
  it('"Hanya kejadian ini" menggeser jam lewat pengecualian', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow();
    const { db } = await renderApp(`/schedule/${kuliah.id}?date=2026-12-14`);
    await db.rows('events').put(kuliah);

    await user.click(await screen.findByRole('link', { name: 'Ubah' }));
    fireEvent.change(await screen.findByLabelText('Jam mulai'), { target: { value: '10:00' } });
    // Lamanya tetap, jadi jam selesainya ikut bergeser.
    expect(screen.getByLabelText('Jam selesai')).toHaveValue('12:00');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await user.click(await screen.findByRole('button', { name: 'Hanya kejadian ini' }));

    await waitFor(async () =>
      expect(await db.rows('event_exceptions').toArray()).toEqual([
        expect.objectContaining({
          event_id: kuliah.id,
          occurrence_date: '2026-12-14',
          action: 'reschedule',
          new_start_time: '10:00',
        }),
      ]),
    );
    expect((await db.rows('events').get(kuliah.id))?.start_time).toBe('07:00:00');
  });

  it('suara HP per jadwal tersimpan tanpa mengubah jadwalnya, dan tampil sebagai tanda', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow();
    const { db } = await renderApp(`/schedule/${kuliah.id}?date=2026-12-14&edit=1`);
    await db.rows('events').put(kuliah);
    await screen.findByLabelText('Nama jadwal');
    await user.click(screen.getByRole('button', { name: /Opsi lainnya/ }));
    const group = await screen.findByRole('group', { name: 'Suara HP' });
    await user.click(within(group).getByRole('radio', { name: 'Getar' }));
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    // Formulirnya juga memuat "Suara HP" dan "Getar"; tunggu sampai ia tertutup.
    await waitFor(() => expect(screen.queryByLabelText('Nama jadwal')).toBeNull());
    const guard = (await db.rows('user_settings').get(TEST_USER))?.guard as {
      autoSilence: { events: Record<string, string> };
    };
    expect(guard.autoSilence.events).toEqual({ [kuliah.id]: 'vibrate' });
  });

  it('mengubah judul tidak bisa "hanya kejadian ini"; "Hapus · ini dan berikutnya" memotong seri', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow();
    const { db } = await renderApp(`/schedule/${kuliah.id}?date=2026-12-14`);
    await db.rows('events').put(kuliah);

    await user.click(await screen.findByRole('link', { name: 'Ubah' }));
    await user.type(await screen.findByLabelText('Nama jadwal'), ' Lanjut');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('button', { name: 'Hanya kejadian ini' })).toBeDisabled();
    // Tutup pilihan cakupan, lalu batalkan ubahan.
    await user.click(screen.getByRole('button', { name: 'Batal' }));

    await user.click(await screen.findByRole('button', { name: 'Batal' }));
    await user.click(await screen.findByRole('button', { name: 'Hapus' }));
    const sheet = await screen.findByRole('dialog');
    await user.click(within(sheet).getByRole('button', { name: 'Ini dan berikutnya' }));
    await waitFor(async () =>
      expect((await db.rows('events').get(kuliah.id))?.until_date).toBe('2026-12-13'),
    );
  });
});

describe('Persiapan sebelum jadwal', () => {
  it('dari detail: langkah dihitung mundur dari jamnya, tersimpan, lalu kembali', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow({ start_time: '08:00:00' });
    const { db } = await renderApp(`/schedule/${kuliah.id}?date=2026-12-14`);
    await db.rows('events').put(kuliah);

    await user.click(await screen.findByRole('link', { name: 'Buat persiapan' }));
    await user.click(await screen.findByRole('button', { name: 'Mandi' }));
    expect(screen.getByText(/^Mulai 07[.:]45, 15 mnt sebelumnya$/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tambah langkah' }));
    const minutes = screen.getAllByLabelText('Menit');
    fireEvent.change(minutes[1] as HTMLElement, { target: { value: '30' } });
    // Langkah tanpa nama tidak tersimpan diam-diam.
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Isi nama langkahnya.')).toBeVisible();
    await user.type(screen.getByLabelText('Langkah 2'), 'Berangkat');

    expect(screen.getByText(/^Mulai 07[.:]15, 45 mnt sebelumnya$/)).toBeInTheDocument();
    expect(screen.getByText(/^Mulai 07[.:]30, 30 mnt sebelumnya$/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(async () => {
      const steps = (await liveEvents(db))
        .filter((e) => e.kind === 'step')
        .sort((a, b) => (a.chain_order ?? 0) - (b.chain_order ?? 0));
      expect(steps.map((s) => [s.title, s.anchor_offset_minutes, s.duration_minutes])).toEqual([
        ['Mandi', -45, 15],
        ['Berangkat', -30, 30],
      ]);
    });
    const link = await screen.findByRole('link', { name: /^Persiapan mulai 07[.:]15$/ });
    expect(link.closest('li')).toHaveTextContent('Mandi, Berangkat');
    // Alarmnya mengikuti langkah pertama, bukan jam kuliahnya.
    expect(
      await screen.findByRole('link', { name: /^Pasang alarm pukul 07[.:]15$/ }),
    ).toBeVisible();
  });

  it('dari "Jadwal baru": pilih jadwalnya dulu, urut jamnya', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/schedule/new?kind=chain');
    expect(await screen.findByText('Belum ada jadwal yang bisa disiapkan')).toBeVisible();
    await db.rows('events').put(eventRow({ title: 'Futsal', start_time: '19:00:00' }));
    await db.rows('events').put(eventRow({ title: 'Praktikum', start_time: '09:00:00' }));
    await screen.findByRole('link', { name: 'Futsal' });
    const list = within(screen.getByRole('main')).getAllByRole('listitem');
    const names = list.map((li) => li.textContent);
    expect(names).toHaveLength(2);
    expect(names[0]).toMatch(/Praktikum/);
    await user.click(screen.getByRole('link', { name: 'Futsal' }));
    expect(await screen.findByText(/^Sebelum Futsal, 19[.:]00$/)).toBeVisible();
    expect(router.state.location.pathname).toMatch(/^\/schedule\/routine\//);
  });
});

describe('Halaman Jadwal', () => {
  it('agenda dan daftar bentrok per pasangan', async () => {
    const { db } = await renderApp('/schedule?view=agenda');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    await db.rows('events').put(
      eventRow({
        title: 'Futsal',
        priority: 1,
        guard_mode: 'none',
        category: 'olahraga',
        start_time: '08:30:00',
      }),
    );

    const conflicts = await screen.findByRole('region', { name: 'Bentrok' });
    expect(await within(conflicts).findByText(/bentrok dengan/)).toBeInTheDocument();
    expect(within(conflicts).getByText(/Salah satunya wajib/)).toBeInTheDocument();
    expect(within(conflicts).getByText(/Saran: pindahkan Futsal ke 09[.:]00–/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Futsal/ }).length).toBeGreaterThan(0);
  });

  it('"Ubah jadwal" di daftar bentrok langsung membuka formulirnya; kembali ke daftarnya', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule?view=agenda');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    await db
      .rows('events')
      .put(eventRow({ title: 'Futsal', priority: 1, category: 'olahraga', start_time: '08:30' }));

    await user.click(await screen.findByRole('link', { name: 'Ubah jadwal' }));
    // Yang ditawarkan untuk digeser adalah yang lebih longgar.
    expect(await screen.findByLabelText('Nama jadwal')).toHaveValue('Futsal');
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('region', { name: 'Bentrok' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Tampilan' })).toHaveValue('agenda');
  });

  it('kegiatan malam menyebut tidur yang hilang per malam, bukan jumlah semua malam', async () => {
    const { db } = await renderApp('/schedule');
    const daily = { rrule: 'FREQ=DAILY', start_date: '2026-12-07' } as const;
    await db.rows('events').put(
      eventRow({
        ...daily,
        kind: 'sleep',
        title: 'Tidur',
        start_time: '22:00:00',
        duration_minutes: 480,
      }),
    );
    await db
      .rows('events')
      .put(
        eventRow({ ...daily, title: 'Jaga malam', start_time: '21:00:00', duration_minutes: 90 }),
      );
    const conflicts = await screen.findByRole('region', { name: 'Bentrok' });
    expect(
      await within(conflicts).findByText('Jaga malam mengurangi tidur 30 mnt per malam'),
    ).toBeInTheDocument();
  });

  it('tanpa bentrok bagiannya hilang; yang lebih dari 7 hari lagi dilipat', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    expect(await screen.findByRole('link', { name: 'Kuliah' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Bentrok' })).toBeNull();

    const once = { kind: 'once', rrule: null, start_date: '2026-12-20' } as const;
    await db.rows('events').put(eventRow({ ...once, title: 'Seminar' }));
    await db.rows('events').put(eventRow({ ...once, title: 'Reuni' }));
    const section = await screen.findByRole('region', { name: 'Bentrok' });
    expect(within(section).queryByText(/bentrok dengan/)).toBeNull();
    await user.click(
      within(section).getByRole('button', { name: '1 bentrok lagi sesudah 7 hari ke depan' }),
    );
    expect(within(section).getByText(/bentrok dengan/)).toHaveTextContent(/Seminar|Reuni/);
    expect(within(section).getByText(/Min 20 Des/)).toBeInTheDocument();
  });

  it('tampilan hari: lingkarannya sama untuk yang berjalan dan yang lewat', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    await db
      .rows('events')
      .put(eventRow({ title: 'Lari', start_time: '04:30:00', duration_minutes: 30 }));

    const day = await screen.findByRole('region', { name: 'Senin, 7 Desember' });
    expect(await within(day).findByText(/^Sekarang, sampai 09[.:]00, wajib$/)).toBeInTheDocument();
    const circle = (title: string) =>
      within(day).getByRole('checkbox', { name: `Tandai ${title} selesai` });
    expect(circle('Kuliah')).not.toBeChecked();
    await user.click(circle('Lari'));
    await waitFor(() => expect(circle('Lari')).toBeChecked());
    await waitFor(async () =>
      expect(await db.rows('checkins').toArray()).toEqual([
        expect.objectContaining({ status: 'done' }),
      ]),
    );

    await user.click(screen.getByRole('button', { name: 'Hari berikutnya' }));
    expect(screen.getByRole('region', { name: 'Selasa, 8 Desember' })).toHaveTextContent(
      'Tidak ada jadwal.',
    );
    await user.click(screen.getByRole('button', { name: 'Hari ini' }));
    expect(screen.getByRole('region', { name: 'Senin, 7 Desember' })).toBeInTheDocument();
  });

  it('tampilan diganti lewat daftar pilihan dan tersimpan di alamatnya', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/schedule');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    const select = await screen.findByRole('combobox', { name: 'Tampilan' });
    await user.selectOptions(select, 'Bulan');
    expect(await screen.findByText('Desember 2026')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?show=month');
    await user.selectOptions(select, 'Hari');
    expect(await screen.findByRole('region', { name: 'Senin, 7 Desember' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('agenda dibuka sepekan demi sepekan, sholat sehari jadi satu baris', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule?view=agenda');
    await setLocation(db);
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));

    const today = await screen.findByRole('region', { name: 'Senin, 7 Desember' });
    const row = await within(today).findByText(/Dzuhur/);
    expect(row.closest('li')).toHaveTextContent(/Ashar.*Maghrib.*Isya/);
    expect(screen.queryByRole('region', { name: 'Senin, 14 Desember' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Muat 7 hari lagi' }));
    expect(await screen.findByRole('region', { name: 'Senin, 14 Desember' })).toBeInTheDocument();
  });

  it('bulan: memilih tanggal menampilkan jadwal hari itu', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule?view=month');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    await user.click(await screen.findByRole('button', { name: 'Senin, 14 Desember, 1 jadwal' }));
    const day = screen.getByRole('region', { name: 'Senin, 14 Desember' });
    expect(within(day).getByRole('link', { name: 'Kuliah' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bulan berikutnya' }));
    expect(screen.getByText('Januari 2027')).toBeInTheDocument();
  });
});

describe('Sholat dan Tidur di Pengaturan (About #234, #260)', () => {
  const settings = async (db: LazyBreakerDb) => db.rows('user_settings').get(TEST_USER);

  it('jam sholat digeser atau disembunyikan, dan jamnya langsung ikut berubah', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/prayer');
    await setLocation(db);
    const prayer = await screen.findByRole('region', { name: 'Sholat' });
    const times = await within(prayer).findByRole('button', { name: 'Jam sholat' });
    expect(times.closest('li')).toHaveTextContent(/Subuh \d\d[.:]\d\d.*Isya \d\d[.:]\d\d/);
    await user.click(times);
    const sheet = await screen.findByRole('dialog', { name: 'Jam sholat' });
    const subuh = within(sheet).getByLabelText('Geser Subuh');
    const before = subuh.closest('li')?.textContent;
    await user.selectOptions(subuh, '3 menit lebih lambat');
    await waitFor(() => expect(subuh.closest('li')?.textContent).not.toBe(before));
    await user.selectOptions(within(sheet).getByLabelText('Geser Isya'), 'Tidak ditampilkan');
    await user.selectOptions(
      within(sheet).getByLabelText('Lama sholat'),
      within(sheet).getByRole('option', { name: /^30\smnt$/ }),
    );
    await waitFor(async () =>
      expect((await settings(db))?.schedule).toMatchObject({
        prayer: {
          adjustments: { subuh: 3 },
          enabledPrayers: ['subuh', 'dzuhur', 'ashar', 'maghrib'],
          durationMinutes: 30,
        },
      }),
    );
    await user.click(within(sheet).getByRole('button', { name: 'Selesai' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(times.closest('li')).not.toHaveTextContent('Isya');
  });

  it('tanda selesai dan kuncinya; semuanya hilang saat waktu sholat dimatikan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/prayer');
    await setLocation(db);
    const prayer = await screen.findByRole('region', { name: 'Sholat' });
    await user.click(
      await within(prayer).findByRole('switch', { name: 'Tandai selesai untuk sholat' }),
    );
    await user.selectOptions(within(prayer).getByLabelText('Kunci aplikasi saat sholat'), 'none');
    await waitFor(async () => {
      expect((await settings(db))?.productivity).toMatchObject({ prayerCheckins: false });
      expect((await settings(db))?.schedule).toMatchObject({ prayer: { guardMode: 'none' } });
    });
    await user.click(within(prayer).getByRole('switch', { name: 'Tampilkan waktu sholat' }));
    await waitFor(() => expect(within(prayer).queryByLabelText('Kota')).toBeNull());
    expect(within(prayer).getAllByRole('listitem')).toHaveLength(1);
  });

  it('batas tidur dipilih, bukan diketik, jadi tersimpan persis yang dipilih', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/prayer');
    const least = await screen.findByLabelText('Beri tahu kalau tidur kurang dari');
    await user.selectOptions(least, screen.getByRole('option', { name: /^8\sjam$/ }));
    await waitFor(async () =>
      expect((await settings(db))?.schedule).toMatchObject({ sleep: { minHealthyMinutes: 480 } }),
    );
    await user.selectOptions(least, 'Tidak perlu');
    await waitFor(async () =>
      expect((await settings(db))?.schedule).toMatchObject({ sleep: { minHealthyMinutes: 0 } }),
    );
    expect(screen.getByRole('link', { name: 'Jam tidur' }).closest('li')).toHaveTextContent(
      'Belum diisi',
    );
  });
});

describe('form jadwal ringkas (About #154)', () => {
  it('opsi lanjutan tersembunyi sampai dibuka; ringkasannya sudah ditulis sebagai kalimat', async () => {
    const user = userEvent.setup();
    await renderApp('/schedule/new?category=kuliah');
    fireEvent.change(await screen.findByLabelText('Jam selesai'), { target: { value: '10:00' } });
    expect(screen.getByText('2 jam 30 mnt')).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Kunci aplikasi' })).toBeNull();
    const more = screen.getByRole('button', { name: /Opsi lainnya/ });
    expect(more).toHaveAccessibleName(
      /Diingatkan 10\smnt sebelumnya\. Wajib dihadiri\. Game dan sosmed dikunci\./,
    );
    expect(more).toHaveAttribute('aria-expanded', 'false');

    await user.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    const lock = screen.getByRole('group', { name: 'Kunci aplikasi' });
    expect(within(lock).getByRole('radio', { name: 'Game dan sosmed' })).toBeChecked();
    expect(screen.getByText('Aplikasi lain tetap bisa dibuka.')).toBeVisible();
  });

  it('"Setiap minggu" cukup memilih hari; selang lain lewat "Atur sendiri"', async () => {
    const user = userEvent.setup();
    await renderApp('/schedule/new');
    const repeat = await screen.findByLabelText('Berulang');
    expect(screen.queryByRole('group', { name: 'Pada hari' })).toBeNull();
    await user.selectOptions(repeat, 'Setiap minggu');
    expect(screen.getByRole('group', { name: 'Pada hari' })).toBeVisible();
    expect(screen.queryByLabelText('Setiap')).toBeNull();
    await user.selectOptions(repeat, 'Atur sendiri');
    expect(screen.getByLabelText('Setiap')).toBeVisible();
  });
});
