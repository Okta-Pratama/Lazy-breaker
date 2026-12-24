import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { androidPlatformWith, FakeGuard } from '@/test/fake-guard';
import { androidPlatformWithWake, FakeWakeAlarm } from '@/test/fake-wake';
import { renderApp, TEST_USER } from '@/test/render-app';

async function fill(label: string, value: string) {
  const input = await screen.findByLabelText(label);
  await userEvent.clear(input);
  await userEvent.type(input, value);
  return input;
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'geolocation');
});

describe('onboarding langkah 3–6 (09-ui-ux §5)', () => {
  it('menyimpan zona waktu, jadwal tidur, dan target harian, lalu menandai selesai', async () => {
    const { db, router } = await renderApp('/onboarding/timezone', { onboarded: false });

    await userEvent.click(await screen.findByRole('radio', { name: /^WITA/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

    await fill('Jam tidur', '23:00');
    await fill('Jam bangun', '05:30');
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

    await userEvent.click(await screen.findByRole('radio', { name: '2 jam' }));
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

    // Langkah Selesai menjelaskan inti aplikasi dan jadwal tidur yang sudah dibuat.
    expect(await screen.findByText('Rencanakan harimu')).toBeInTheDocument();
    expect(screen.getByText('Dapatkan Waktu Santai')).toBeInTheDocument();
    expect(
      await screen.findByText(/Jadwal tidurmu \(23:00–05:30\) sudah dibuat/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mulai pakai Lazybreaker' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    const profile = await db.rows('profiles').get(TEST_USER);
    expect(profile?.timezone).toBe('Asia/Makassar');
    expect(profile?.onboarding_completed).toBe(true);
    const settings = await db.rows('user_settings').get(TEST_USER);
    expect(settings?.schedule).toMatchObject({ sleep: { targetMinutes: 390 } });
    expect(settings?.ui).toMatchObject({
      onboardingDraft: { sleepTime: '23:00', wakeTime: '05:30' },
    });
    expect(settings?.productivity).toMatchObject({ dailyTargetMinutes: 120 });
    // Jam tidur langsung menjadi jadwal tidur harian (About #154).
    const sleepEvents = (await db.rows('events').toArray()).filter((e) => e.kind === 'sleep');
    expect(sleepEvents).toHaveLength(1);
    expect(sleepEvents[0]).toMatchObject({
      title: 'Tidur',
      start_time: '23:00',
      duration_minutes: 390,
      rrule: 'FREQ=DAILY',
      timezone: 'Asia/Makassar',
      guard_mode: 'strict',
    });
    // Semua tersimpan offline dulu, lalu dikirim lewat antrean sync.
    const queued = (await db.outbox.toArray()).map((e) => e.table);
    expect(queued).toEqual(expect.arrayContaining(['profiles', 'user_settings']));
  });

  it('kembali ke langkah jam tidur lalu mengubahnya → jadwal tidur yang sama diperbarui', async () => {
    const { db, router } = await renderApp('/onboarding/schedule', { onboarded: false });
    await fill('Jam tidur', '22:00');
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByRole('radio', { name: '2 jam' });
    await router.navigate('/onboarding/schedule');
    await fill('Jam tidur', '23:30');
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByRole('radio', { name: '2 jam' });
    const sleepEvents = (await db.rows('events').toArray()).filter((e) => e.kind === 'sleep');
    expect(sleepEvents).toHaveLength(1);
    expect(sleepEvents[0]?.start_time).toBe('23:30');
  });

  it('zona lain: diketik dan ditolak bila tidak dikenal', async () => {
    const { db } = await renderApp('/onboarding/timezone', { onboarded: false });
    await userEvent.click(await screen.findByRole('radio', { name: 'Zona lain' }));
    await fill('Nama zona waktu', 'Asia/Singapore');
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByLabelText('Jam tidur');
    expect((await db.rows('profiles').get(TEST_USER))?.timezone).toBe('Asia/Singapore');
  });

  it('menolak zona waktu yang tidak dikenal', async () => {
    await renderApp('/onboarding/timezone', { onboarded: false });
    await userEvent.click(await screen.findByRole('radio', { name: 'Zona lain' }));
    await fill('Nama zona waktu', 'Mars/Base');
    await userEvent.tab();
    expect(await screen.findByText(/Zona waktu tidak dikenal/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    expect(screen.getByLabelText('Nama zona waktu')).toBeInTheDocument();
  });

  it('lokasi opsional: "Pakai lokasi saat ini" mengisi koordinat untuk waktu sholat', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (
          ok: (p: { coords: { latitude: number; longitude: number } }) => void,
        ) => {
          ok({ coords: { latitude: -7.7543, longitude: 113.2159 } });
        },
      },
    });
    const { db } = await renderApp('/onboarding/timezone', { onboarded: false });
    await userEvent.click(await screen.findByRole('button', { name: 'Pakai lokasi saat ini' }));
    expect(
      await screen.findByText('Probolinggo', { selector: 'option:checked' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByLabelText('Jam tidur');
    const profile = await db.rows('profiles').get(TEST_USER);
    expect(profile?.latitude).toBeCloseTo(-7.7543, 4);
    expect(profile?.longitude).toBeCloseTo(113.2159, 4);
  });

  it('dibuka ulang di tengah jalan → lanjut dari langkah terakhir', async () => {
    const first = await renderApp('/onboarding/timezone', { onboarded: false });
    await userEvent.click(await screen.findByRole('radio', { name: /^WIB/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByLabelText('Jam tidur');
    const step = await first.db.kv.get('onboarding.step');
    first.unmount();

    const second = await renderApp('/', { onboarded: false });
    await second.db.kv.put(step ?? { key: 'onboarding.step', value: null });
    await second.router.navigate('/');
    await waitFor(() => expect(second.router.state.location.pathname).toBe('/onboarding/schedule'));
  });

  it('Android: dari langkah Selesai bisa langsung mengatur Lazy Guard (boleh dilewati)', async () => {
    const guard = new FakeGuard();
    const { router, db } = await renderApp('/onboarding/done', {
      onboarded: false,
      platform: androidPlatformWith(guard),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Atur Lazy Guard sekarang' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/guard/setup'));
    const profile = await db.rows('profiles').get(TEST_USER);
    expect(profile?.onboarding_completed).toBe(true);
  });

  it('Android: langkah 7 Wake Up dibuka dari Selesai ke penjelasan izin alarm', async () => {
    const { router } = await renderApp('/onboarding/done', {
      onboarded: false,
      platform: androidPlatformWithWake(new FakeWakeAlarm()),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Atur alarm Wake Up sekarang' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/wakeup/setup'));
    expect(await screen.findByRole('heading', { name: 'Alarm tepat waktu' })).toBeInTheDocument();
  });

  it('web: tidak menawarkan Lazy Guard maupun Wake Up di langkah Selesai', async () => {
    await renderApp('/onboarding/done', { onboarded: false });
    await screen.findByRole('button', { name: 'Mulai pakai Lazybreaker' });
    expect(
      screen.queryByRole('button', { name: 'Atur Lazy Guard sekarang' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Atur alarm Wake Up sekarang' }),
    ).not.toBeInTheDocument();
  });
});
