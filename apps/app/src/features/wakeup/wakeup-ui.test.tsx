import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { androidPlatformWithWake, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp, TEST_USER } from '@/test/render-app';

async function liveAlarms(app: Awaited<ReturnType<typeof renderApp>>) {
  return (await app.db.rows('wake_alarms').toArray()).filter((a) => a.deleted_at === null);
}

describe('Wake Up di web', () => {
  it('membuat alarm jam tetap dari form; muncul di daftar dengan ringkasan', async () => {
    const app = await renderApp('/wakeup');
    await userEvent.click(await screen.findByRole('link', { name: 'Tambah alarm' }));
    expect(await screen.findByRole('heading', { name: 'Alarm baru' })).toBeInTheDocument();
    expect(
      await screen.findByText(/berbunyi di HP setelah aplikasi Android tersinkron/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Beri nama alarm.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Nama alarm'), 'Kuliah pagi');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByText('Kuliah pagi')).toBeInTheDocument();
    expect(screen.getByText(/^05[.:]00$/)).toBeInTheDocument();
    expect(screen.getByText('Sen–Jum')).toBeInTheDocument();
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

  it('alarm ikut sholat: tanpa lokasi muncul petunjuk mengatur lokasi', async () => {
    await renderApp('/wakeup/new');
    await userEvent.type(await screen.findByLabelText('Nama alarm'), 'Subuh');
    await userEvent.click(screen.getByRole('radio', { name: 'Ikut waktu sholat' }));
    await userEvent.selectOptions(screen.getByLabelText('Geser'), '-15');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('15 menit sebelum Subuh')).toBeInTheDocument();
    expect(screen.getByText(/Atur lokasi di Pengaturan/)).toBeInTheDocument();
  });

  it('mematikan, lalu menghapus alarm lewat dialog konfirmasi', async () => {
    const app = await renderApp('/wakeup/new');
    await userEvent.type(await screen.findByLabelText('Nama alarm'), 'Tes');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await userEvent.click(await screen.findByRole('switch', { name: 'Aktifkan Tes' }));
    await waitFor(async () => expect((await liveAlarms(app))[0]?.is_enabled).toBe(false));

    await userEvent.click(screen.getByRole('link', { name: 'Tes' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Hapus alarm' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Hapus alarm' }),
    );
    await waitFor(async () => expect(await liveAlarms(app)).toEqual([]));
    expect(await screen.findByRole('heading', { name: 'Alarm & Kunci' })).toBeInTheDocument();
  });

  it('membungkam alarm: jelas di Alarm & Kunci dan Hari Ini, lalu dibunyikan lagi', async () => {
    const app = await renderApp('/guard');
    const mute = async () =>
      ((await app.db.rows('user_settings').get(TEST_USER))?.wakeup as { alarmMute?: unknown })
        .alarmMute;
    await userEvent.click(await screen.findByRole('button', { name: 'Jangan bunyikan alarm' }));
    const sheet = await screen.findByRole('dialog', { name: 'Jangan bunyikan alarm' });
    await userEvent.click(within(sheet).getByRole('radio', { name: 'Diam total' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Bungkam alarm' }));
    expect(await screen.findByText('Alarm dibungkam')).toBeInTheDocument();
    expect(await mute()).toMatchObject({ mode: 'silent' });

    await app.router.navigate('/');
    expect(await screen.findByText(/Alarm dibungkam sampai/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bunyikan' }));
    await waitFor(async () => expect(await mute()).toBeNull());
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
    await userEvent.click(await screen.findByRole('button', { name: 'Nyalakan 24 jam' }));
    expect(await screen.findByText(/Aktif sampai/)).toBeInTheDocument();
    const row = await app.db.rows('user_settings').get(TEST_USER);
    expect((row?.wakeup as { sickModeUntil: string | null }).sickModeUntil).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Matikan' }));
    expect(await screen.findByRole('button', { name: 'Nyalakan 24 jam' })).toBeInTheDocument();
  });
});

describe('Wake Up di Android', () => {
  it('izin belum lengkap → layar penjelasan per izin, lalu membuka pengaturan sistem', async () => {
    const wake = new FakeWakeAlarm();
    await renderApp('/wakeup/new', { platform: androidPlatformWithWake(wake) });
    await userEvent.type(await screen.findByLabelText('Nama alarm'), 'Bangun');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText(/Izin belum lengkap/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Lengkapi izin' }));

    expect(await screen.findByRole('heading', { name: 'Alarm tepat waktu' })).toBeInTheDocument();
    expect(screen.getByText('Langkah 1 dari 4')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    expect(await screen.findByText('Izin sudah diberikan.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

    expect(
      await screen.findByRole('heading', { name: 'Tampil penuh saat terkunci' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka pengaturan' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Lanjut' }));
    // Notifikasi sudah diizinkan.
    await userEvent.click(await screen.findByRole('button', { name: 'Lanjut' }));
    expect(
      await screen.findByText(/tidak disimpan dan tidak dikirim ke mana pun/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Selesai' }));
    expect(wake.opened).toEqual(['exactAlarm', 'fullScreenIntent']);
    // Kamera dilewati: alarm default (wajah + benda) memberi tahu bahwa diganti matematika.
    expect(await screen.findByRole('heading', { name: 'Alarm & Kunci' })).toBeInTheDocument();
  });

  it('alarm baru dikirim ke native; alarm dimatikan → layar pagi', async () => {
    const wake = new FakeWakeAlarm();
    wake.permissions = {
      exactAlarm: true,
      fullScreenIntent: true,
      notifications: true,
      camera: true,
    };
    const app = await renderApp('/wakeup/new', { platform: androidPlatformWithWake(wake) });
    await userEvent.type(await screen.findByLabelText('Nama alarm'), 'Bangun');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await screen.findByText('Bangun');

    await waitFor(
      () => {
        const last = wake.applied.at(-1) as { alarms?: { label: string }[] } | undefined;
        expect(last?.alarms?.map((a) => a.label)).toEqual(['Bangun']);
      },
      { timeout: 5_000 },
    );

    await app.router.navigate('/settings/guard');
    await userEvent.click(await screen.findByRole('button', { name: 'Uji bunyi' }));
    expect(await screen.findByText(/berbunyi 5 detik/)).toBeInTheDocument();
    expect(wake.tests).toEqual([{ seconds: 5 }]);

    wake.dismiss('log-1');
    await waitFor(() => expect(app.router.state.location.pathname).toBe('/wakeup/morning'));
    expect(await screen.findByRole('button', { name: 'Mulai hari' })).toBeInTheDocument();
  }, 15_000);

  it('ujung ke ujung: log native → wake_logs + check-in → layar pagi menampilkan bonus', async () => {
    const wake = new FakeWakeAlarm();
    wake.permissions = {
      exactAlarm: true,
      fullScreenIntent: true,
      notifications: true,
      camera: true,
    };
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
        'Bangun tepat waktu. Bonus Waktu Santai +5 menit.',
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
    const checkins = (await app.db.rows('checkins').toArray()).filter((c) => c.source === 'wake');
    expect(checkins.map((c) => c.status)).toEqual(['done']);
  }, 15_000);
});
