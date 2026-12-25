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
  it('linimasa: yang sedang berjalan, sholat berikutnya + celah, dan check-in tersimpan', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await setLocation(db);
    const kuliah = eventRow();
    await db.rows('events').put(kuliah);

    const panel = await screen.findByRole('region', { name: 'Sekarang Kuliah' });
    expect(within(panel).getByText(/^Sampai 09[.:]00, sisa 1 jam 48 mnt$/)).toBeInTheDocument();
    // Dzuhur Jakarta 7 Des ±11:47; tidak ada jadwal lain, jadi ada celah.
    expect(await screen.findByText(/^Ada celah/)).toBeInTheDocument();

    await user.click(await within(panel).findByRole('button', { name: 'Tandai selesai' }));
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
    expect(await within(panel).findByRole('button', { name: 'Urungkan' })).toBeInTheDocument();
    expect(within(panel).getByText('Ditandai selesai')).toBeInTheDocument();
  });

  it('di web tidak mengaku mengunci aplikasi atau menyenyapkan HP', async () => {
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow({ guard_mode: 'focus' }));
    const panel = await screen.findByRole('region', { name: 'Sekarang Kuliah' });
    expect(await within(panel).findByRole('button', { name: 'Tandai selesai' })).toBeVisible();
    expect(within(panel).queryByText(/Mengunci aplikasi|HP senyap|HP bergetar/)).toBeNull();
  });

  it('membuka jadwal dari Hari Ini lalu Kembali: pulang ke Hari Ini, juga setelah mengubahnya', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/');
    await db.rows('events').put(eventRow({ title: 'Praktikum', start_time: '10:00:00' }));
    const next = await screen.findByRole('region', { name: 'Berikutnya' });
    await user.click(await within(next).findByRole('link', { name: 'Praktikum' }));
    await user.click(await screen.findByRole('button', { name: 'Ubah' }));
    await user.click(await screen.findByRole('link', { name: 'Kembali' }));
    await user.click(await screen.findByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('region', { name: 'Berikutnya' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('"Tambah" di samping Berikutnya: Kembali lewat pilihan jenis, lalu ke Hari Ini', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/');
    const next = await screen.findByRole('region', { name: 'Berikutnya' });
    await user.click(within(next).getByRole('link', { name: 'Tambah jadwal' }));
    await user.click(await screen.findByRole('button', { name: /^Rutin/ }));
    expect(await screen.findByLabelText('Nama jadwal')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('button', { name: /^Rutin/ })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('waktu luang: menyebut sampai kapan dan yang berikutnya; "Mulai fokus" membuka timer', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow({ title: 'Praktikum', start_time: '10:00:00' }));

    const panel = await screen.findByRole('region', { name: 'Sekarang Waktu luang' });
    expect(within(panel).getByText(/^Sampai 10[.:]00, sisa 2 jam 48 mnt$/)).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Tandai selesai' })).toBeNull();
    const next = screen.getByRole('region', { name: 'Berikutnya' });
    expect(within(next).getByRole('listitem')).toHaveTextContent(/10[.:]00PraktikumWajib2 jam/);

    await user.click(await within(panel).findByRole('button', { name: 'Mulai fokus' }));
    expect(await screen.findByRole('dialog', { name: 'Mulai sesi' })).toBeInTheDocument();
    await closeDialog(user);
  });

  it('"Mulai fokus" saat ada kegiatan mengisi catatannya dengan nama kegiatan itu', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/');
    await db.rows('events').put(eventRow());
    const panel = await screen.findByRole('region', { name: 'Sekarang Kuliah' });
    await user.click(await within(panel).findByRole('button', { name: 'Mulai fokus' }));
    const sheet = await screen.findByRole('dialog', { name: 'Mulai sesi' });
    expect(within(sheet).getByDisplayValue('Kuliah')).toBeInTheDocument();
    await closeDialog(user);
  });

  it('daftar berikutnya yang panjang dipotong lima baris dulu', async () => {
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
    const more = await within(next).findByRole('button', { name: 'Tampilkan 3 lagi' });
    expect(within(next).getAllByRole('listitem')).toHaveLength(5);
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
    const next = screen.getByRole('region', { name: 'Berikutnya' });
    expect(within(next).queryByRole('checkbox')).toBeNull();
    await user.click(toggle);
    await user.click(within(next).getByRole('button', { name: 'Pilihan lain untuk Lari' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Telat' }));
    await waitFor(async () =>
      expect(await db.rows('checkins').toArray()).toEqual([
        expect.objectContaining({ status: 'late' }),
      ]),
    );
    expect(await within(next).findByText('Telat')).toBeInTheDocument();
    expect(within(next).getByRole('checkbox', { name: 'Tandai Lari selesai' })).toBeChecked();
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
    const name = 'Atur lokasi agar waktu sholat muncul';
    expect(await screen.findByRole('link', { name })).toHaveAttribute('href', '/settings/schedule');
    await user.click(screen.getByRole('button', { name: 'Tutup petunjuk lokasi' }));
    await waitFor(() => expect(screen.queryByRole('link', { name })).toBeNull());
    expect((await db.rows('user_settings').get(TEST_USER))?.ui).toMatchObject({
      prayerHintDismissed: true,
    });
  });
});

describe('Membuat jadwal', () => {
  it('wizard Rutin: default kategori kuliah = Wajib + Fokus, RRULE hari ini', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/schedule/new');
    await user.click(await screen.findByRole('button', { name: /^Rutin/ }));
    await user.type(await screen.findByLabelText('Nama jadwal'), 'Kuliah Algoritma');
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
    await waitFor(() => expect(router.state.location.pathname).toBe(`/schedule/${row?.id ?? ''}`));
  });

  it('bentrok berat (Wajib × Wajib) hanya bisa disimpan dengan konfirmasi', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule/new?kind=routine');
    await db
      .rows('events')
      .put(eventRow({ title: 'Praktikum', start_time: '08:00:00', duration_minutes: 60 }));
    await user.type(await screen.findByLabelText('Nama jadwal'), 'Kuliah Basis Data');

    expect(await screen.findByText('Bentrok berat')).toBeInTheDocument();
    expect(
      screen.getByText(
        /Kuliah Basis Data bentrok dengan Praktikum|Praktikum bentrok dengan Kuliah Basis Data/,
      ),
    ).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Simpan' });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: /tetap ingin menyimpan/ }));
    expect(save).toBeEnabled();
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
    expect(await screen.findByText('Tidur 6 jam 30 menit')).toBeInTheDocument();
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

describe('Mengubah jadwal berulang', () => {
  it('"Hanya kejadian ini" menggeser jam lewat pengecualian', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow();
    const { db } = await renderApp(`/schedule/${kuliah.id}?date=2026-12-14`);
    await db.rows('events').put(kuliah);

    await user.click(await screen.findByRole('button', { name: 'Ubah' }));
    fireEvent.change(await screen.findByLabelText('Jam mulai'), { target: { value: '10:00' } });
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
    expect(await screen.findByText('Suara HP')).toBeInTheDocument();
    expect(await screen.findByText('Getar')).toBeInTheDocument();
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

    await user.click(await screen.findByRole('button', { name: 'Ubah' }));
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

describe('Rangkaian Rutinitas', () => {
  it('langkah dihitung mundur dari jadwal utama dan tersimpan', async () => {
    const user = userEvent.setup();
    const kuliah = eventRow({ start_time: '08:00:00' });
    const { db } = await renderApp(`/schedule/routine/${kuliah.id}`);
    await db.rows('events').put(kuliah);

    await user.click(await screen.findByRole('button', { name: 'Tambah langkah' }));
    await user.click(screen.getByRole('button', { name: 'Tambah langkah' }));
    await user.type(screen.getByLabelText('Langkah 1'), 'Mandi');
    await user.type(screen.getByLabelText('Langkah 2'), 'Berangkat');
    const minutes = screen.getAllByLabelText('Menit');
    await user.clear(minutes[1] ?? (minutes[0] as HTMLElement));
    await user.type(minutes[1] ?? (minutes[0] as HTMLElement), '30');

    expect(screen.getByText(/^mulai 07[.:]15 \(-45 menit\)$/)).toBeInTheDocument();
    expect(screen.getByText(/^mulai 07[.:]30 \(-30 menit\)$/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simpan rangkaian' }));

    await waitFor(async () => {
      const steps = (await liveEvents(db))
        .filter((e) => e.kind === 'step')
        .sort((a, b) => (a.chain_order ?? 0) - (b.chain_order ?? 0));
      expect(steps.map((s) => [s.title, s.anchor_offset_minutes, s.duration_minutes])).toEqual([
        ['Mandi', -45, 15],
        ['Berangkat', -30, 30],
      ]);
    });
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
    expect(within(conflicts).getByText('Peringatan')).toBeInTheDocument();
    expect(within(conflicts).getByText(/Saran: pindahkan Futsal ke 09[.:]00–/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Futsal/ }).length).toBeGreaterThan(0);
  });

  it('"Ubah jadwal" di daftar bentrok langsung membuka formulirnya; kembali ke detail', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    await db
      .rows('events')
      .put(eventRow({ title: 'Futsal', priority: 1, category: 'olahraga', start_time: '08:30' }));

    await user.click(await screen.findByRole('link', { name: 'Ubah jadwal' }));
    // Yang ditawarkan untuk digeser adalah yang lebih longgar.
    expect(await screen.findByLabelText('Nama jadwal')).toHaveValue('Futsal');
    await user.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Futsal' })).toBeInTheDocument();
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

  it('tampilan hari: yang berjalan bertombol Selesai, yang lewat ditandai lewat "…"', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/schedule');
    await db.rows('events').put(eventRow({ title: 'Kuliah' }));
    await db
      .rows('events')
      .put(eventRow({ title: 'Lari', start_time: '04:30:00', duration_minutes: 30 }));

    const day = await screen.findByRole('region', { name: 'Senin, 7 Desember' });
    expect(await within(day).findByText(/^Sekarang, sampai 09[.:]00, wajib$/)).toBeInTheDocument();
    expect(within(day).getByRole('button', { name: 'Tandai Kuliah selesai' })).toBeInTheDocument();
    expect(within(day).queryByRole('button', { name: 'Tandai Lari selesai' })).toBeNull();
    await user.click(await within(day).findByRole('button', { name: 'Tandai Lari' }));
    await user.click(within(day).getByRole('button', { name: 'Tandai Lari selesai' }));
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

  it('pengaturan: matikan check-in sholat', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/settings/schedule');
    await user.click(await screen.findByRole('checkbox', { name: 'Tanya check-in sholat' }));
    await waitFor(async () =>
      expect((await db.rows('user_settings').get(TEST_USER))?.productivity).toMatchObject({
        prayerCheckins: false,
      }),
    );
  });
});

describe('form jadwal ringkas (About #154)', () => {
  it('opsi lanjutan tersembunyi sampai dibuka; durasi bisa dipilih cepat', async () => {
    await renderApp('/schedule/new?kind=routine');
    await screen.findByLabelText('Nama jadwal');
    expect(screen.queryByRole('group', { name: 'Batasi HP selama jadwal ini' })).toBeNull();
    const more = screen.getByRole('button', { name: /Opsi lainnya/ });
    expect(more).toHaveAccessibleName(/Wajib · Fokus · 1 pengingat/);
    expect(more).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(screen.getByRole('checkbox', { name: /^2\sjam$/ }));
    expect(screen.getByLabelText('Durasi (menit)')).toHaveValue(120);

    await userEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('group', { name: 'Batasi HP selama jadwal ini' })).toBeVisible();
    expect(
      screen.getByText('Game & sosmed dikunci; aplikasi lain tetap bisa dibuka.'),
    ).toBeVisible();
  });

  it('rutin cukup memilih hari; pola lain dibuka lewat "Ubah pola"', async () => {
    await renderApp('/schedule/new?kind=routine');
    expect(await screen.findByRole('group', { name: 'Setiap minggu, pada hari' })).toBeVisible();
    expect(screen.queryByLabelText('Setiap')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /Ubah pola/ }));
    expect(screen.getByLabelText('Setiap')).toBeVisible();
  });
});
