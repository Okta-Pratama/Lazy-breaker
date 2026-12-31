import {
  computeCoachMetrics,
  defaultUserSettings,
  type CoachMetrics,
  type RowOf,
} from '@lazy-breaker/core';
import type { LazyBreakerDb } from '@lazy-breaker/db';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createPlatform } from '@lazy-breaker/platform';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COACH_NOTIFIED_KEY } from './components/CoachNotifier';
import { renderApp, TEST_USER } from '@/test/render-app';

const REPORT = 'c0c00000-0000-4000-8000-000000000001';
const TS = '2026-12-13T12:00:00.000Z';

function metrics(): CoachMetrics {
  const base = computeCoachMetrics({
    timeZone: 'Asia/Jakarta',
    dayStart: '04:00:00',
    now: new Date(TS),
    settings: defaultUserSettings(),
    sessions: [],
    types: [],
    ledger: [],
    usage: [],
    apps: [],
    guardEvents: [],
    checkins: [],
    wakeLogs: [],
  });
  return {
    ...base,
    productivity: { ...base.productivity, totalMinutes: 900, daysTargetMet: 5, streakCurrent: 3 },
    guard: { ...base.guard, grantedMinutes: 420, usedMinutes: 380 },
  };
}

function reportRow(patch: Partial<RowOf<'coach_reports'>> = {}): RowOf<'coach_reports'> {
  return {
    id: REPORT,
    user_id: TEST_USER,
    period_start: '2026-12-07',
    period_end: '2026-12-13',
    metrics: metrics(),
    summary: 'Minggu yang solid, kamu konsisten ngoding pagi.',
    wins: [{ text: 'Fokus pagi stabil', key: null, params: {} }],
    patterns: [],
    suggestions: [
      {
        title: 'Naikkan jatah santai',
        detail: 'Kamu layak.',
        key: null,
        params: {},
        action: { type: 'adjust_base_quota', payload: { minutes: 999 } },
      },
      {
        title: 'Jalan sore',
        detail: 'Sore masih kosong.',
        key: null,
        params: {},
        action: {
          type: 'add_event',
          payload: { title: 'Jalan sore', startTime: '16:30', durationMinutes: 30 },
        },
      },
      { title: 'Tidur lebih awal', detail: 'Coba 22.30.', key: null, params: {}, action: null },
    ],
    suggested_base_quota_minutes: 72,
    status: 'new',
    model: 'claude-haiku-5-5',
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    ...patch,
  };
}

async function enableCoach(db: LazyBreakerDb) {
  const row = await db.rows('user_settings').get(TEST_USER);
  if (!row) throw new Error('settings belum ada');
  await db.rows('user_settings').put({ ...row, coach: { enabled: true } });
}

const settingsOf = async (db: LazyBreakerDb) => {
  const row = await db.rows('user_settings').get(TEST_USER);
  return row as unknown as {
    guard: { baseDailyMinutes?: number };
    productivity: { dailyTargetMinutes?: number };
    coach: Record<string, unknown>;
  };
};

const rowOf = async (title: string) =>
  (await screen.findByRole('heading', { level: 3, name: title })).closest('li') as HTMLElement;

/** Urungkan mengenali baris yang berubah dari jamnya, jadi jamnya harus maju. */
const tick = () => vi.setSystemTime(Date.now() + 1000);

describe('Saran mingguan', () => {
  // Minggu 13 Desember 2026 pukul 19.30 WIB: laporan 7–13 Desember baru saja dibuat.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-13T19:30:00+07:00') });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('di Perkembangan: ajakan saat mati, lalu saran yang belum dijawab (About #168)', async () => {
    const app = await renderApp('/focus/stats');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Perkembangan' }, { timeout: 15_000 }),
    ).toBeInTheDocument();
    const row = await screen.findByRole('link', { name: 'Saran mingguan' });
    expect(row).toHaveAttribute('href', '/coach');
    expect(row.closest('li')).toHaveTextContent('Mau saran dari AI seminggu sekali?');

    await enableCoach(app.db);
    expect(
      await screen.findByText('Laporan pertama dibuat hari Minggu pukul 19.00.'),
    ).toBeInTheDocument();

    await app.db.rows('coach_reports').put(reportRow());
    expect(await screen.findByText('3 saran untukmu')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Saran mingguan' }));
    expect(await screen.findByRole('link', { name: 'Kembali' })).toHaveAttribute(
      'href',
      '/focus/stats',
    );
  }, 20_000);

  it('persetujuan menjelaskan data yang dikirim, lalu menyimpan pilihan', async () => {
    const app = await renderApp('/coach');
    expect(await screen.findByRole('region', { name: 'Yang dikirim ke AI' })).toBeInTheDocument();
    expect(screen.getByText(/Judul tugas, catatan, isi buku/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Buat sekarang' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('switch', { name: 'Sertakan nama aplikasi' }));
    await userEvent.click(screen.getByRole('button', { name: 'Nyalakan saran mingguan' }));
    await waitFor(async () =>
      expect((await settingsOf(app.db)).coach).toMatchObject({
        enabled: true,
        shareAppNames: true,
        includeFinance: false,
      }),
    );
    expect(await screen.findByText('Belum ada laporan')).toBeInTheDocument();
  });

  it('membuat laporan, menerapkan saran dengan angka yang tertulis, dan mengurungkannya', async () => {
    const app = await renderApp('/coach', {
      setupCoach: (coach) => {
        coach.result = { kind: 'created', reportId: REPORT };
      },
    });
    await enableCoach(app.db);
    app.coach.onRequest = () =>
      app.db
        .rows('coach_reports')
        .put(reportRow())
        .then(() => undefined);

    await userEvent.click(await screen.findByRole('button', { name: 'Buat sekarang' }));
    expect(await screen.findByText('Laporannya sudah siap')).toBeInTheDocument();
    const panel = await screen.findByRole('region', { name: /3 saran untukmu$/ });
    expect(panel).toHaveTextContent('7–13 Des 2026, ditulis AI');
    expect(panel).toHaveTextContent('Minggu yang solid, kamu konsisten ngoding pagi.');
    const numbers = screen.getByRole('region', { name: 'Angka minggu itu' });
    expect(within(numbers).getByText('15 jam')).toBeInTheDocument();
    expect(within(numbers).getByText('Dari jatah 7 jam')).toBeInTheDocument();
    // Minggu ini sudah punya laporan, jadi tidak ditawarkan lagi.
    expect(screen.queryByRole('button', { name: 'Buat sekarang' })).toBeNull();

    // AI menulis 999 menit; yang tertulis dan yang tersimpan sama-sama sudah dibatasi.
    const raise = await rowOf('Naikkan jatah santai');
    expect(raise).toHaveTextContent(
      /Waktu Santai tiap hari jadi 1\sjam 12\smnt, sekarang 1\sjam\./,
    );
    tick();
    await userEvent.click(within(raise).getByRole('button', { name: 'Terapkan' }));
    expect(await within(raise).findByText('Diterapkan')).toBeInTheDocument();
    expect((await settingsOf(app.db)).guard.baseDailyMinutes).toBe(72);
    tick();
    await userEvent.click(await screen.findByRole('button', { name: 'Urungkan' }));
    expect(await within(raise).findByRole('button', { name: 'Terapkan' })).toBeInTheDocument();
    expect((await settingsOf(app.db)).guard.baseDailyMinutes ?? 60).toBe(60);

    tick();
    await userEvent.click(within(raise).getByRole('button', { name: 'Terapkan' }));
    expect(await within(raise).findByText('Diterapkan')).toBeInTheDocument();
    const sleep = await rowOf('Tidur lebih awal');
    await userEvent.click(within(sleep).getByRole('button', { name: 'Abaikan' }));
    expect(await within(sleep).findByText('Diabaikan')).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: /1 saran untukmu$/ })).toBeInTheDocument();

    const stored = await app.db.rows('coach_reports').get(REPORT);
    expect(stored?.status).toBe('accepted');
    expect((stored?.suggestions as Array<{ state?: string }>).map((s) => s.state ?? null)).toEqual([
      'applied',
      null,
      'dismissed',
    ]);
  }, 20_000);

  it('saran jadwal baru ditandai diterapkan setelah jadwalnya disimpan', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').put(reportRow());
    const open = async () => {
      const walk = await rowOf('Jalan sore');
      await userEvent.click(within(walk).getByRole('link', { name: 'Buka formulir jadwal' }));
      expect(await screen.findByDisplayValue('Jalan sore')).toBeInTheDocument();
      expect(screen.getByDisplayValue('16:30')).toBeInTheDocument();
    };
    await open();
    await userEvent.click(screen.getByRole('link', { name: 'Kembali' }));
    expect(
      within(await rowOf('Jalan sore')).getByRole('link', { name: 'Buka formulir jadwal' }),
    ).toBeInTheDocument();

    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(app.router.state.location.pathname).toBe('/coach'));
    expect(await within(await rowOf('Jalan sore')).findByText('Diterapkan')).toBeInTheDocument();
    expect(app.router.state.location.search).toBe('');
    expect((await app.db.rows('events').toArray()).map((e) => e.title)).toContain('Jalan sore');
  }, 20_000);

  it('laporan otomatis: teks dari i18n, dan bonus satu kali masuk ledger sekali saja', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').put(
      reportRow({
        summary: '',
        model: null,
        wins: [{ text: '', key: 'streak', params: { count: 3 } }],
        patterns: [
          { text: '', key: 'peakHour', params: { hour: 9 } },
          { text: '', key: 'topType', params: { name: 'Ngoding', minutes: 90 } },
        ],
        suggestions: [
          {
            title: '',
            detail: '',
            key: 'keepGoing',
            params: {},
            action: { type: 'bonus_once', payload: { minutes: 10 } },
          },
        ],
        suggested_base_quota_minutes: null,
      }),
    );
    const panel = await screen.findByRole('region', { name: /1 saran untukmu$/ });
    expect(panel).toHaveTextContent('7–13 Des 2026, disusun otomatis');
    expect(panel).toHaveTextContent(/Kamu fokus 15\sjam dan mencapai target 5 dari 7 hari\./);
    expect(screen.getByText('Target tercapai 3 hari berturut-turut.')).toBeInTheDocument();
    expect(screen.getByText('Paling fokus sekitar pukul 09.00.')).toBeInTheDocument();
    expect(screen.getByText('Waktu terbanyak untuk Ngoding, 1 jam 30 mnt.')).toBeInTheDocument();

    const row = await rowOf('Pertahankan ritmenya');
    expect(row).toHaveTextContent(/Waktu Santai ditambah 10\smnt, hanya hari ini\./);
    await userEvent.click(within(row).getByRole('button', { name: 'Terapkan' }));
    await waitFor(async () => {
      const rows = (await app.db.rows('quota_ledger').toArray()).filter(
        (r) => r.reason === 'coach_adjust',
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        delta_minutes: 10,
        created_by: 'coach',
        ref_id: REPORT,
        ref_table: 'coach_reports',
      });
    });
  });

  it('jatah yang disarankan server menjadi saran biasa yang bisa dijawab', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').put(reportRow({ suggestions: [] }));
    const row = await rowOf('Sesuaikan Waktu Santai');
    expect(row).toHaveTextContent(/jadi 1\sjam 12\smnt, sekarang 1\sjam\./);
    await userEvent.click(within(row).getByRole('button', { name: 'Abaikan' }));
    expect(await within(row).findByText('Diabaikan')).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: /Semua saran sudah dijawab$/ }),
    ).toBeInTheDocument();
    expect((await app.db.rows('coach_reports').get(REPORT))?.status).toBe('dismissed');
  });

  it('laporan lama hanya untuk dibaca, dan yang terbaru dibuka lagi dari daftarnya', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').bulkPut([
      reportRow(),
      reportRow({
        id: 'c0c00000-0000-4000-8000-000000000002',
        period_start: '2026-11-30',
        period_end: '2026-12-06',
      }),
    ]);
    await userEvent.click(await screen.findByRole('link', { name: /^30 Nov\s–\s6 Des 2026$/ }));
    expect(await screen.findByRole('region', { name: /Fokus 15\sjam$/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Terapkan' })).toBeNull();
    expect(within(await rowOf('Naikkan jatah santai')).getByText('Tidak dijawab')).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: '7–13 Des 2026' }));
    expect(await screen.findByRole('button', { name: 'Terapkan' })).toBeInTheDocument();
  });

  it('minggu yang belum selesai: tanya dulu, lalu jelaskan kalau gagal', async () => {
    vi.setSystemTime(new Date('2026-12-10T10:00:00+07:00')); // Kamis
    const app = await renderApp('/coach', {
      setupCoach: (coach) => {
        coach.result = { kind: 'offline' };
      },
    });
    await enableCoach(app.db);
    expect(await screen.findByText('Minggu, 13 Desember pukul 19.00.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buat sekarang' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Buat laporan sekarang?' });
    expect(dialog).toHaveTextContent('minggu ini baru berjalan 4 hari');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tunggu dulu' }));
    expect(app.coach.calls).toBe(0);

    await userEvent.click(await screen.findByRole('button', { name: 'Buat sekarang' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Buat sekarang' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak ada internet.');
    expect(app.coach.calls).toBe(1);
  });

  it('Pengaturan: menyebut minggu mana yang dibaca, dan laporan lama tetap ada saat dimatikan', async () => {
    const app = await renderApp('/settings/coach');
    // Belum pernah menyala: persetujuannya ada di halaman Saran mingguan.
    expect(await screen.findByRole('link', { name: 'Lihat penjelasannya' })).toHaveAttribute(
      'href',
      '/coach',
    );
    await enableCoach(app.db);
    const day = await screen.findByLabelText('Hari laporan');
    expect(screen.getByText('Isinya minggu itu, Senin sampai Minggu.')).toBeInTheDocument();
    await userEvent.selectOptions(day, 'Senin');
    expect(
      await screen.findByText('Isinya minggu sebelumnya, Senin sampai Minggu.'),
    ).toBeInTheDocument();
    await userEvent.selectOptions(day, 'Kamis');
    expect(
      await screen.findByText('Isinya hari Senin sampai Kamis di minggu itu.'),
    ).toBeInTheDocument();

    await app.db.rows('coach_reports').put(reportRow());
    await userEvent.click(screen.getByRole('switch', { name: 'Saran dari AI' }));
    expect(await screen.findByText('Mati, tidak ada yang dikirim ke AI')).toBeInTheDocument();
    await app.router.navigate('/coach');
    expect(await screen.findByText(/^Saran mingguan sedang mati/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /3 saran untukmu$/ })).toBeInTheDocument();
  });
});

describe('notifikasi laporan siap', () => {
  it('laporan baru diberitahukan sekali; laporan lama tidak', async () => {
    const showNow = vi.fn(() => Promise.resolve());
    const base = createPlatform('web');
    const platform = {
      ...base,
      notifications: {
        ...base.notifications,
        checkPermission: () => Promise.resolve('granted' as const),
        showNow,
      },
    };
    const app = await renderApp('/schedule', { platform });
    await waitFor(async () => expect(await app.db.kv.get(COACH_NOTIFIED_KEY)).toBeDefined());
    expect(showNow).not.toHaveBeenCalled();

    // Laporan masuk lewat sync berikutnya.
    app.gateway.serverWrite('coach_reports', reportRow({ created_at: '2026-12-20T00:00:00.000Z' }));
    window.dispatchEvent(new Event('online'));
    await waitFor(() =>
      expect(showNow).toHaveBeenCalledWith(
        expect.objectContaining({ channel: 'coach', title: 'Saran mingguanmu siap' }),
      ),
    );
    window.dispatchEvent(new Event('online'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(showNow).toHaveBeenCalledTimes(1);
  });
});
