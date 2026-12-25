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
import { describe, expect, it, vi } from 'vitest';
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

describe('AI Coach', () => {
  it('di Perkembangan: ajakan saat mati, lalu saran yang belum dijawab (About #168)', async () => {
    const app = await renderApp('/focus/stats');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Perkembangan' }, { timeout: 15_000 }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: /Mau saran mingguan dari AI\?/ }),
    ).toHaveAttribute('href', '/coach');

    await enableCoach(app.db);
    expect(await screen.findByText('Laporan berikutnya Minggu pukul 19:00.')).toBeInTheDocument();

    await app.db.rows('coach_reports').put(reportRow());
    const tips = await screen.findByRole('link', { name: /3 saran untukmu/ });
    expect(tips).toHaveTextContent('Minggu yang solid, kamu konsisten ngoding pagi.');
    await userEvent.click(tips);
    expect(await screen.findByRole('link', { name: 'Kembali' })).toHaveAttribute(
      'href',
      '/focus/stats',
    );
  }, 20_000);

  it('opt-in menjelaskan data yang dikirim, lalu menyimpan pilihan', async () => {
    const app = await renderApp('/coach');
    expect(
      await screen.findByText('Yang dikirim ke AI (hanya angka ringkasan)'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Judul tugas, catatan, isi buku/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Buat laporan minggu ini' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText(/Sertakan nama aplikasi/));
    await userEvent.click(screen.getByRole('button', { name: 'Aktifkan Coach' }));
    await waitFor(async () =>
      expect((await app.db.rows('user_settings').get(TEST_USER))?.coach).toMatchObject({
        enabled: true,
        shareAppNames: true,
        includeFinance: false,
      }),
    );
    expect(await screen.findByText('Belum ada laporan')).toBeInTheDocument();
    expect(screen.getByText(/setiap Minggu pukul 19:00/)).toBeInTheDocument();
  });

  it('membuat laporan, Terapkan jatah (di-clamp ulang), dan Abaikan saran', async () => {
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

    await userEvent.click(await screen.findByRole('button', { name: 'Buat laporan minggu ini' }));
    expect(await screen.findByText('Laporan minggu ini siap.')).toBeInTheDocument();
    expect(
      await screen.findByText('Minggu yang solid, kamu konsisten ngoding pagi.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ditulis AI')).toBeInTheDocument();
    expect(screen.getByText('15 jam')).toBeInTheDocument();
    expect(screen.getByText('6 jam 20 mnt dari 7 jam')).toBeInTheDocument();
    // Bentuk aksi disimpan Edge Function sudah di-clamp; di sini 999 → tetap dibatasi saat diterapkan.
    expect(screen.getByText('Jatah dasar Waktu Santai jadi 999 menit/hari')).toBeInTheDocument();

    const raise = screen.getByText('Naikkan jatah santai').closest('li') as HTMLElement;
    await userEvent.click(within(raise).getByRole('button', { name: 'Terapkan' }));
    await waitFor(async () => {
      const guard = (await app.db.rows('user_settings').get(TEST_USER))?.guard as {
        baseDailyMinutes?: number;
      };
      expect(guard.baseDailyMinutes).toBe(72);
    });
    expect(await within(raise).findByText('Diterapkan')).toBeInTheDocument();

    const sleep = screen.getByText('Tidur lebih awal').closest('li') as HTMLElement;
    await userEvent.click(within(sleep).getByRole('button', { name: 'Abaikan' }));
    expect(await within(sleep).findByText('Diabaikan')).toBeInTheDocument();

    const stored = await app.db.rows('coach_reports').get(REPORT);
    expect(stored?.status).toBe('accepted');
    expect((stored?.suggestions as Array<{ state?: string }>).map((s) => s.state ?? null)).toEqual([
      'applied',
      null,
      'dismissed',
    ]);
  });

  it('saran jadwal membuka form jadwal baru yang sudah terisi', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').put(reportRow());
    const walk = (await screen.findByText('Jalan sore', { selector: 'h3' })).closest(
      'li',
    ) as HTMLElement;
    await userEvent.click(within(walk).getByRole('button', { name: 'Buka form jadwal' }));
    expect(await screen.findByDisplayValue('Jalan sore')).toBeInTheDocument();
    expect(screen.getByDisplayValue('16:30')).toBeInTheDocument();
    expect(app.router.state.location.pathname).toBe('/schedule/new');
  });

  it('laporan template: teks dari i18n; bonus satu kali masuk ledger sekali saja', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').put(
      reportRow({
        summary: '',
        model: null,
        wins: [{ text: '', key: 'streak', params: { count: 3 } }],
        patterns: [{ text: '', key: 'peakHour', params: { hour: 9 } }],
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
    expect(await screen.findByText('Laporan otomatis')).toBeInTheDocument();
    expect(
      screen.getByText(/produktif 900 menit dan mencapai target 5 dari 7 hari/),
    ).toBeInTheDocument();
    expect(screen.getByText('Streak 3 hari berturut-turut.')).toBeInTheDocument();
    expect(screen.getByText('Paling produktif sekitar pukul 9.00.')).toBeInTheDocument();
    expect(screen.getByText('Pertahankan ritmenya')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Terapkan' }));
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

  it('kartu jatah disarankan & abaikan seluruh laporan', async () => {
    const app = await renderApp('/coach');
    await enableCoach(app.db);
    await app.db.rows('coach_reports').put(reportRow({ suggestions: [] }));
    expect(await screen.findByText('72 menit/hari (sekarang 60 menit).')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Abaikan laporan ini' }));
    await waitFor(async () =>
      expect((await app.db.rows('coach_reports').get(REPORT))?.status).toBe('dismissed'),
    );
    // Tampilan diperbarui lewat live query setelah tulisan Dexie: tunggu, jangan cek sinkron.
    await waitFor(() => {
      expect(screen.queryByText('Jatah dasar disarankan')).not.toBeInTheDocument();
    });
  });

  it('pesan saat Coach mati di server atau offline', async () => {
    const app = await renderApp('/coach', {
      setupCoach: (coach) => {
        coach.result = { kind: 'offline' };
      },
    });
    await enableCoach(app.db);
    await userEvent.click(await screen.findByRole('button', { name: 'Buat laporan minggu ini' }));
    expect(await screen.findByText('Tidak terhubung. Coba lagi saat online.')).toBeInTheDocument();
    expect(app.coach.calls).toBe(1);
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
        expect.objectContaining({ channel: 'coach', title: 'Laporan mingguanmu siap' }),
      ),
    );
    window.dispatchEvent(new Event('online'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(showNow).toHaveBeenCalledTimes(1);
  });
});
