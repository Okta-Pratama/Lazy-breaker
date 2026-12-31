import { newId } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { androidPlatformWithWake, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp, TEST_USER } from '@/test/render-app';

async function liveAlarms(app: Awaited<ReturnType<typeof renderApp>>) {
  return (await app.db.rows('wake_alarms').toArray()).filter((a) => a.deleted_at === null);
}

/** Kembali dari layar pengaturan Android. */
const comeBack = () =>
  act(() => {
    window.dispatchEvent(new Event('focus'));
  });

const ALL_GRANTED = {
  exactAlarm: true,
  fullScreenIntent: true,
  notifications: true,
  camera: true,
};

type EventInput = Parameters<Repository<'events'>['create']>[0];

/** Kuliah tiap hari pukul 07.00, tanpa akhir. */
const addClass = (db: LazyBreakerDb, other: Partial<EventInput> = {}) =>
  createRepository(db, 'events', { now: Date.now, newId, userId: () => TEST_USER }).create({
    kind: 'recurring',
    title: 'Kuliah Basis Data',
    category: 'kuliah',
    description: null,
    color: null,
    icon: null,
    timezone: 'Asia/Jakarta',
    start_date: '2026-09-07',
    start_time: '07:00:00',
    duration_minutes: 90,
    all_day: false,
    rrule: 'FREQ=DAILY',
    until_date: null,
    anchor_event_id: null,
    anchor_offset_minutes: null,
    chain_order: null,
    priority: 2,
    guard_mode: 'none',
    reminder_offsets: [],
    location: null,
    is_active: true,
    ...other,
  });

describe('Alarm di web', () => {
  it('alarm yang sudah tidak ada: dijelaskan, dan ada tombol ke semua alarm', async () => {
    const { router } = await renderApp('/wakeup/0193a000-0000-7000-8000-00000000dead');
    expect(await screen.findByText('Alarm tidak ditemukan')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Lihat semua alarm' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/guard');
    });
  });

  it('membuat alarm jam tetap: disebut kapan berbunyi, lalu tampil di panel dan daftarnya', async () => {
    const app = await renderApp('/wakeup');
    expect(await screen.findByRole('heading', { name: 'Belum ada alarm' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Tambah alarm' }));
    expect(await screen.findByRole('heading', { name: 'Alarm baru' })).toBeInTheDocument();
    expect(
      screen.getByText('Bunyinya di HP Android yang masuk dengan akunmu.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('Setiap Senin sampai Jumat.')).toBeInTheDocument();
    expect(screen.getByText(/^Berbunyi .+ 05\.00, .+ lagi\.$/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Nama (opsional)'), 'Kuliah pagi');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    const list = await screen.findByRole('region', { name: 'Alarm' });
    expect(within(list).getByRole('link', { name: 'Kuliah pagi' })).toBeInTheDocument();
    expect(within(list).getByText('Senin sampai Jumat')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '05.00' })).toBeInTheDocument();
    expect(screen.getByText(/^"Kuliah pagi" berbunyi .+ 05\.00/)).toBeInTheDocument();
    const [alarm] = await liveAlarms(app);
    expect(alarm).toMatchObject({
      user_id: TEST_USER,
      time_mode: 'fixed',
      repeat_days: [1, 2, 3, 4, 5],
      snooze_max: 0,
      max_ring_minutes: 15,
      is_enabled: true,
    });
    expect(alarm?.challenges.map((c) => c.type)).toEqual(['face', 'math']);
  });

  it('nama yang dikosongkan diisi dari sholatnya; tanpa kota, panelnya meminta kota', async () => {
    const app = await renderApp('/wakeup/new');
    await userEvent.selectOptions(await screen.findByLabelText('Waktu bunyi'), 'Ikut sholat');
    await userEvent.selectOptions(screen.getByLabelText('Berbunyi'), 'start:-15');
    expect(
      screen.getByText('Setelah disimpan, isi kotamu supaya jamnya bisa dihitung.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('heading', { name: 'Isi kotamu dulu' })).toBeInTheDocument();
    expect(screen.getByText(/^15\smnt sebelum Subuh/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Isi kota' })[0]).toHaveAttribute(
      'href',
      '/settings/prayer',
    );
    expect((await liveAlarms(app))[0]).toMatchObject({
      label: 'Subuh',
      linked_prayer: 'subuh',
      offset_minutes: -15,
    });
  });

  it('ikut jadwal: berbunyi sebelum mulai, bukan sebelum selesai', async () => {
    const app = await renderApp('/wakeup/new');
    await addClass(app.db);
    await userEvent.selectOptions(await screen.findByLabelText('Waktu bunyi'), 'Ikut jadwal');
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Jadwal' }),
      'Kuliah Basis Data',
    );
    expect(screen.getByLabelText('Berbunyi')).toHaveDisplayValue(/^10\smnt sebelum mulai$/);
    expect(await screen.findByText(/^Berbunyi .+ 06\.50, /)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByRole('link', { name: 'Kuliah Basis Data' })).toBeInTheDocument();
    expect((await liveAlarms(app))[0]).toMatchObject({
      label: 'Kuliah Basis Data',
      linked_anchor: 'start',
      offset_minutes: -10,
    });
  });

  it('mematikan, lalu menghapus alarm; keduanya bisa diurungkan', async () => {
    const app = await renderApp('/wakeup/new');
    await userEvent.type(await screen.findByLabelText('Nama (opsional)'), 'Tes');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await userEvent.click(await screen.findByRole('switch', { name: 'Nyalakan Tes' }));
    await waitFor(async () => expect((await liveAlarms(app))[0]?.is_enabled).toBe(false));
    expect(await screen.findByRole('heading', { name: 'Semua alarm mati' })).toBeInTheDocument();
    await screen.findByText('"Tes" dimatikan');
    await userEvent.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(async () => expect((await liveAlarms(app))[0]?.is_enabled).toBe(true));

    await userEvent.click(screen.getByRole('link', { name: 'Tes' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Hapus' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Hapus' }),
    );
    await waitFor(async () => expect(await liveAlarms(app)).toEqual([]));
    expect(await screen.findByRole('heading', { name: 'Belum ada alarm' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByRole('link', { name: 'Tes' })).toBeInTheDocument();
  });

  it('perubahan yang belum disimpan ditanyakan dulu sebelum ditinggal', async () => {
    const app = await renderApp('/wakeup/new');
    await userEvent.type(await screen.findByLabelText('Nama (opsional)'), 'Tes');
    await userEvent.click(screen.getByRole('link', { name: 'Kembali' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Buang perubahan?' });
    expect(within(dialog).getByText('Perubahan alarm ini belum disimpan.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lanjut mengubah' }));
    expect(screen.getByLabelText('Nama (opsional)')).toHaveValue('Tes');

    await userEvent.click(screen.getByRole('link', { name: 'Kembali' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Buang' }));
    await waitFor(() => expect(app.router.state.location.pathname).toBe('/guard'));
    expect(await liveAlarms(app)).toEqual([]);
  });

  it('membungkam alarm: jelas di Alarm & Kunci dan Hari Ini, lalu dinyalakan lagi', async () => {
    const app = await renderApp('/wakeup/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Simpan' }));
    const mute = async () =>
      ((await app.db.rows('user_settings').get(TEST_USER))?.wakeup as { alarmMute?: unknown })
        .alarmMute;
    await userEvent.click(await screen.findByRole('button', { name: 'Jangan bunyikan' }));
    const sheet = await screen.findByRole('dialog', { name: 'Jangan bunyikan alarm' });
    await userEvent.click(within(sheet).getByRole('radio', { name: 'Diam total' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Matikan sementara' }));
    expect(
      await screen.findByRole('heading', { name: 'Alarm dimatikan sementara' }),
    ).toBeInTheDocument();
    expect(await mute()).toMatchObject({ mode: 'silent' });
    expect(screen.getByText(/^Berbunyi lagi .+05\.00\.$/)).toBeInTheDocument();

    await app.router.navigate('/');
    expect(await screen.findByText(/Alarm dimatikan sementara, sampai/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bunyikan lagi' }));
    await waitFor(async () => expect(await mute()).toBeNull());
  });

  it('ada jadwal tidur: lamanya tidur sampai alarm berbunyi ikut disebut', async () => {
    const app = await renderApp('/wakeup/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Simpan' }));
    await screen.findByRole('heading', { name: '05.00' });
    expect(screen.queryByText('Tidur')).toBeNull();
    await addClass(app.db, {
      kind: 'sleep',
      title: 'Tidur',
      category: 'tidur',
      start_time: '22:30:00',
      duration_minutes: 420,
    });
    expect(await screen.findByText(/^6\sjam\s30\smnt$/)).toBeInTheDocument();
    expect(screen.getByText('22.30')).toBeInTheDocument();
  });

  it('setelah alarm dihentikan darurat, langsung menawarkan membungkam yang lain', async () => {
    const app = await renderApp('/guard?mute=1');
    expect(
      await screen.findByText(/Alarm berhenti\. Kalau masih di tempat yang sama/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tutup' }));
    await waitFor(() => expect(app.router.state.location.search).toBe(''));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Mode Sakit menyala 24 jam dan bisa dimatikan', async () => {
    const app = await renderApp('/settings/guard');
    const until = async () =>
      ((await app.db.rows('user_settings').get(TEST_USER))?.wakeup as { sickModeUntil?: unknown })
        .sickModeUntil;
    const toggle = await screen.findByRole('switch', { name: 'Mode Sakit' });
    await userEvent.click(toggle);
    expect(
      await screen.findByText(/^Tantangan wajah diganti soal hitungan sampai /),
    ).toBeInTheDocument();
    expect(await until()).toEqual(expect.any(String));
    await userEvent.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(await until()).toBeNull();
  });
});

describe('Alarm di Android', () => {
  it('izin yang kurang dijelaskan satu per satu, dan lanjut sendiri begitu diberikan', async () => {
    const wake = new FakeWakeAlarm();
    await renderApp('/wakeup/new', { platform: androidPlatformWithWake(wake) });
    await userEvent.type(await screen.findByLabelText('Nama (opsional)'), 'Bangun');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText(/^Izin belum lengkap: alarm bisa terlambat/)).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: 'Lengkapi izin' }));

    // Notifikasi sudah diizinkan, jadi tidak ditanyakan lagi.
    expect(await screen.findByRole('heading', { name: 'Alarm tepat waktu' })).toBeInTheDocument();
    expect(screen.getByText('Langkah 1 dari 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    comeBack();
    expect(
      await screen.findByRole('heading', { name: 'Tampil penuh saat terkunci' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Alarm tepat waktu sudah diizinkan.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    comeBack();
    expect(await screen.findByRole('heading', { name: 'Kamera' })).toBeInTheDocument();
    expect(screen.getByText(/tidak disimpan dan tidak dikirim ke mana pun/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nanti saja' }));

    expect(wake.opened).toEqual(['exactAlarm', 'fullScreenIntent']);
    expect(await screen.findByRole('heading', { name: 'Alarm & Kunci' })).toBeInTheDocument();
    // Alarm bawaan memakai wajah: tanpa kamera, penggantinya disebut.
    expect(
      await screen.findByText('Izin kamera belum ada, jadi tantangan wajah diganti soal hitungan.'),
    ).toBeInTheDocument();
  });

  it('kurang satu izin: langsung ke izin itu; ditolak → disebut apa yang harus dicari', async () => {
    const wake = new FakeWakeAlarm();
    wake.permissions = { ...ALL_GRANTED, exactAlarm: false };
    wake.openPermissionSettings = (type) => {
      wake.opened.push(type);
      return Promise.resolve();
    };
    await renderApp('/wakeup/setup', { platform: androidPlatformWithWake(wake) });
    expect(await screen.findByRole('heading', { name: 'Alarm tepat waktu' })).toBeInTheDocument();
    expect(screen.queryByText(/^Langkah/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    expect(screen.queryByRole('alert')).toBeNull();
    comeBack();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Belum diizinkan. Buka lagi, cari Lazybreaker, lalu nyalakan.',
    );
  });

  it('alarm baru dikirim ke native; alarm dimatikan → layar pagi', async () => {
    const wake = new FakeWakeAlarm();
    wake.permissions = { ...ALL_GRANTED };
    const app = await renderApp('/wakeup/new', { platform: androidPlatformWithWake(wake) });
    await userEvent.type(await screen.findByLabelText('Nama (opsional)'), 'Bangun');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await screen.findByRole('link', { name: 'Bangun' });

    await waitFor(
      () => {
        const last = wake.applied.at(-1) as { alarms?: { label: string }[] } | undefined;
        expect(last?.alarms?.map((a) => a.label)).toEqual(['Bangun']);
      },
      { timeout: 5_000 },
    );

    await app.router.navigate('/settings/guard');
    await userEvent.click(await screen.findByRole('button', { name: 'Bunyikan' }));
    expect(await screen.findByText('Alarm berbunyi 5 detik.')).toBeInTheDocument();
    expect(wake.tests).toEqual([{ seconds: 5 }]);

    // Zona waktunya diganti di Pengaturan: jam bunyinya dihitung ulang dan dikirim lagi ke HP.
    const sent = wake.applied.length;
    await app.router.navigate('/settings/general');
    await userEvent.selectOptions(await screen.findByLabelText('Zona waktu'), 'WITA (Makassar)');
    await waitFor(() => expect(wake.applied.length).toBeGreaterThan(sent), { timeout: 5_000 });

    wake.dismiss('log-1');
    await waitFor(() => expect(app.router.state.location.pathname).toBe('/wakeup/morning'));
    expect(await screen.findByRole('button', { name: 'Mulai hari' })).toBeInTheDocument();
  }, 20_000);

  it('suara alarm didengarkan lewat bunyi alarm HP, dengan volume yang dipilih', async () => {
    const wake = new FakeWakeAlarm();
    wake.permissions = { ...ALL_GRANTED };
    await renderApp('/wakeup/new', { platform: androidPlatformWithWake(wake) });
    await userEvent.click(await screen.findByRole('button', { name: /^Suara dan tunda/ }));
    await userEvent.selectOptions(screen.getByLabelText('Suara'), 'builtin:loud_3');
    await userEvent.click(screen.getByRole('button', { name: 'Dengarkan' }));
    expect(wake.tests).toEqual([{ seconds: 3, sound: 'builtin:loud_3', volumePercent: 100 }]);
  });

  it('ujung ke ujung: log native → wake_logs + check-in → layar pagi menampilkan bonus', async () => {
    const wake = new FakeWakeAlarm();
    wake.permissions = { ...ALL_GRANTED };
    const now = Date.now();
    const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
    wake.pull = {
      logs: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          alarmId: null,
          scheduledFor: iso(-180_000),
          rangAt: iso(-180_000),
          dismissedAt: iso(-60_000),
          dismissedBy: 'challenge',
          snoozeCount: 0,
          challengeResults: [{ type: 'face', passed: true, seconds: 40, attempts: 1 }],
        },
      ],
      cursor: 'c2',
    };
    const app = await renderApp('/wakeup', { platform: androidPlatformWithWake(wake) });
    await screen.findByRole('link', { name: 'Tambah alarm' });
    wake.dismiss('33333333-3333-4333-8333-333333333333');
    await waitFor(() => expect(app.router.state.location.pathname).toBe('/wakeup/morning'));
    expect(
      await screen.findByText(
        'Bangun tepat waktu, Waktu Santai bertambah 5 menit.',
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
    const checkins = (await app.db.rows('checkins').toArray()).filter((c) => c.source === 'wake');
    expect(checkins.map((c) => c.status)).toEqual(['done']);
  }, 15_000);
});
