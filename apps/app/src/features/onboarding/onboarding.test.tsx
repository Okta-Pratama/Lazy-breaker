import { screen, waitFor, within } from '@testing-library/react';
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

    // Langkah Selesai menjelaskan inti aplikasi dan jadwal tidur yang sudah dibuat. Panel di samping
    // menulis hal yang sama di setiap langkah, jadi tunggu tombol langkah ini lalu cari di formulirnya.
    const mulai = await screen.findByRole('button', { name: 'Mulai pakai Lazybreaker' });
    const isi = within(mulai.closest('form') as HTMLElement);
    expect(isi.getByText('Rencanakan harimu')).toBeInTheDocument();
    expect(isi.getByText('Dapatkan Waktu Santai')).toBeInTheDocument();
    expect(await isi.findByText(/Jadwal tidurmu \(23:00–05:30\) sudah dibuat/)).toBeInTheDocument();
    await userEvent.click(mulai);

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

  it('pengaturan akun belum terunduh: langkahnya menunggu, bukan macet setelah "Lanjut"', async () => {
    const { db } = await renderApp('/onboarding/schedule', { onboarded: false });
    const lanjut = await screen.findByRole('button', { name: 'Lanjut' });
    const row = await db.rows('user_settings').get(TEST_USER);
    if (!row) throw new Error('baris pengaturan tidak ada');
    // Profil dan pengaturan diunduh bersamaan, jadi profil bisa tiba lebih dulu.
    await db.rows('user_settings').delete(TEST_USER);
    expect(await screen.findByRole('status')).toHaveTextContent('Menyiapkan data akunmu');
    expect(lanjut).not.toBeInTheDocument();
    await db.rows('user_settings').put(row);
    await userEvent.click(await screen.findByRole('button', { name: 'Lanjut' }));
    expect(await screen.findByRole('radio', { name: '2 jam' })).toBeInTheDocument();
  });

  it('zona lain dipilih dari daftar kota, jadi tidak bisa salah ketik', async () => {
    const { db } = await renderApp('/onboarding/timezone', { onboarded: false });
    await userEvent.click(await screen.findByRole('radio', { name: 'Zona lain' }));
    await userEvent.selectOptions(screen.getByLabelText('Pilih zona'), 'Singapore');
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByLabelText('Jam tidur');
    expect((await db.rows('profiles').get(TEST_USER))?.timezone).toBe('Asia/Singapore');
  });

  it('kembali memilih zona Indonesia menutup daftarnya', async () => {
    const { db } = await renderApp('/onboarding/timezone', { onboarded: false });
    await userEvent.click(await screen.findByRole('radio', { name: 'Zona lain' }));
    await userEvent.selectOptions(screen.getByLabelText('Pilih zona'), 'Singapore');
    await userEvent.click(screen.getByRole('radio', { name: /^WITA/ }));
    expect(screen.queryByLabelText('Pilih zona')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await screen.findByLabelText('Jam tidur');
    expect((await db.rows('profiles').get(TEST_USER))?.timezone).toBe('Asia/Makassar');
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
    await userEvent.click(
      await screen.findByRole('button', { name: 'Atur kunci aplikasi sekarang' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/guard/setup'));
    const profile = await db.rows('profiles').get(TEST_USER);
    expect(profile?.onboarding_completed).toBe(true);
  });

  it('Android: langkah 7 Wake Up dibuka dari Selesai ke penjelasan izin alarm', async () => {
    const { router } = await renderApp('/onboarding/done', {
      onboarded: false,
      platform: androidPlatformWithWake(new FakeWakeAlarm()),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Atur alarm sekarang' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/wakeup/setup'));
    expect(await screen.findByRole('heading', { name: 'Alarm tepat waktu' })).toBeInTheDocument();
  });

  it('web: tidak menawarkan Lazy Guard maupun Wake Up di langkah Selesai', async () => {
    await renderApp('/onboarding/done', { onboarded: false });
    await screen.findByRole('button', { name: 'Mulai pakai Lazybreaker' });
    expect(
      screen.queryByRole('button', { name: 'Atur kunci aplikasi sekarang' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Atur alarm sekarang' })).not.toBeInTheDocument();
  });
});
