import { describe, expect, it, vi } from 'vitest';
import {
  COACH_CRON_BATCH,
  handleCoachRequest,
  runCoachCron,
  runCoachForUser,
  settingsFromRow,
  type CoachHttpDeps,
  type CoachQuery,
  type CoachRawRows,
  type CoachReportRow,
  type CoachStore,
} from './job';
import { wib } from './test-helpers';

const USER = '10000000-0000-4000-8000-000000000001';
const TYPE = 'a0000000-0000-4000-8000-000000000001';
const POCKET = 'b0000000-0000-4000-8000-000000000001';

const profile = { timezone: 'Asia/Jakarta', locale: 'id', day_start_time: '04:00:00' };
const coachOn = { coach: { enabled: true, weeklyDay: 7, weeklyTime: '19:00' } };

function emptyRows(): CoachRawRows {
  return {
    types: [{ id: TYPE, is_productive: true, weight: 1, name: 'Ngoding' }],
    sessions: [
      {
        id: 'c0000000-0000-4000-8000-000000000001',
        activity_type_id: TYPE,
        source: 'timer',
        started_at: wib('2026-12-08', '09:00').toISOString(),
        ended_at: wib('2026-12-08', '10:00').toISOString(),
        paused_seconds: 0,
        active_seconds: 3600,
        idle_seconds: 0,
        idle_kept_seconds: 0,
        focus_rating: 4,
        deleted_at: null,
        note: 'rahasia',
      },
      { id: 'rusak' }, // dilewati validasi
    ],
    ledger: [],
    usage: [],
    apps: [],
    guardEvents: [],
    checkins: [],
    wakeLogs: [],
    finance: null,
  };
}

class FakeStore implements CoachStore {
  users = new Map<string, { profile: unknown; settings: unknown }>([
    [USER, { profile, settings: coachOn }],
  ]);
  reports: Array<CoachReportRow & { id: string }> = [];
  queries: CoachQuery[] = [];
  rows = emptyRows();
  duplicateNext = false;

  loadUser(userId: string) {
    return Promise.resolve(this.users.get(userId) ?? null);
  }
  findReportId(userId: string, periodStart: string) {
    const found = this.reports.find((r) => r.user_id === userId && r.period_start === periodStart);
    return Promise.resolve(found?.id ?? null);
  }
  loadRows(query: CoachQuery) {
    this.queries.push(query);
    return Promise.resolve(this.rows);
  }
  insertReport(row: CoachReportRow) {
    if (this.duplicateNext) {
      this.reports.push({ ...row, id: 'r-other' });
      return Promise.resolve({ id: null, duplicate: true });
    }
    const id = `r${this.reports.length + 1}`;
    this.reports.push({ ...row, id });
    return Promise.resolve({ id, duplicate: false });
  }
  listCoachUserIds() {
    return Promise.resolve([...this.users.keys()]);
  }
}

const reply = {
  summary: 'Minggu yang bagus.',
  wins: [],
  patterns: [],
  suggestions: [],
  suggestedBaseQuotaMinutes: 999,
};

function deps(store: FakeStore, now = wib('2026-12-13', '19:30')): CoachHttpDeps {
  return {
    store,
    now,
    generate: vi.fn(() => Promise.resolve(reply)),
    model: 'claude-haiku-5-5',
    expectedCronSecret: 'rahasia-cron',
    verifyUser: (token) => Promise.resolve(token === 'jwt-ok' ? USER : null),
  };
}

describe('settingsFromRow', () => {
  it('bagian rusak jatuh ke bawaan tanpa merusak bagian lain', () => {
    const s = settingsFromRow({ guard: { baseDailyMinutes: 'banyak' }, coach: { enabled: true } });
    expect(s.guard.baseDailyMinutes).toBe(60);
    expect(s.coach.enabled).toBe(true);
    expect(settingsFromRow(null).coach.enabled).toBe(false);
  });
});

describe('runCoachForUser', () => {
  it('membuat laporan AI: metrik tanpa catatan, angka di-clamp, rentang query benar', async () => {
    const store = new FakeStore();
    const generate = vi.fn(() => Promise.resolve(reply));
    const result = await runCoachForUser(USER, 'manual', { ...deps(store), generate });
    expect(result).toEqual({ status: 'created', reportId: 'r1', source: 'ai' });
    const report = store.reports[0];
    expect(report).toMatchObject({
      user_id: USER,
      period_start: '2026-12-07',
      period_end: '2026-12-13',
      summary: 'Minggu yang bagus.',
      suggested_base_quota_minutes: 72,
      model: 'claude-haiku-5-5',
    });
    expect(report?.metrics.productivity.totalMinutes).toBe(60);
    expect(JSON.stringify(report)).not.toContain('rahasia');
    const prompt = (generate.mock.calls[0] as unknown[] | undefined)?.[0] as
      { user: string } | undefined;
    expect(prompt?.user).not.toContain('rahasia');
    expect(store.queries[0]).toEqual({
      userId: USER,
      fromDay: '2026-12-07',
      fromInstant: '2026-12-06T21:00:00.000Z',
      sessionsSince: '2026-08-08T21:00:00.000Z',
      finance: null,
    });
  });

  it('tanpa opt-in tidak membaca data sama sekali', async () => {
    const store = new FakeStore();
    store.users.set(USER, { profile, settings: { coach: { enabled: false } } });
    expect(await runCoachForUser(USER, 'manual', deps(store))).toEqual({ status: 'disabled' });
    expect(store.queries).toHaveLength(0);
  });

  it('maksimal satu laporan per minggu, termasuk saat dua permintaan balapan', async () => {
    const store = new FakeStore();
    await runCoachForUser(USER, 'manual', deps(store));
    expect(await runCoachForUser(USER, 'manual', deps(store))).toEqual({
      status: 'exists',
      reportId: 'r1',
    });

    const racing = new FakeStore();
    racing.duplicateNext = true;
    expect(await runCoachForUser(USER, 'manual', deps(racing))).toEqual({
      status: 'exists',
      reportId: 'r-other',
    });
  });

  it('cron menunggu hari & jam pilihan; tombol manual boleh kapan saja', async () => {
    const store = new FakeStore();
    const early = deps(store, wib('2026-12-13', '18:00'));
    expect(await runCoachForUser(USER, 'cron', early)).toEqual({ status: 'not_due' });
    expect(await runCoachForUser(USER, 'manual', early)).toMatchObject({ status: 'created' });
  });

  it('ditekan hari Senin: laporannya tentang minggu yang sudah selesai, bukan satu hari', async () => {
    const store = new FakeStore();
    const monday = deps(store, wib('2026-12-14', '08:30'));
    expect(await runCoachForUser(USER, 'manual', monday)).toMatchObject({ status: 'created' });
    expect(store.reports[0]).toMatchObject({
      period_start: '2026-12-07',
      period_end: '2026-12-13',
      metrics: { daysCovered: 7 },
    });
    // Minggu yang baru mulai tetap dapat laporannya sendiri di hari pilihannya.
    const sunday = deps(store, wib('2026-12-20', '19:30'));
    expect(await runCoachForUser(USER, 'cron', sunday)).toMatchObject({ status: 'created' });
    expect(store.reports[1]).toMatchObject({ period_start: '2026-12-14' });
  });

  it('tanpa kunci API atau saat AI gagal → template', async () => {
    const store = new FakeStore();
    const log = vi.fn();
    const result = await runCoachForUser(USER, 'manual', {
      ...deps(store),
      generate: () => Promise.reject(new Error('overloaded')),
      log,
    });
    expect(result).toMatchObject({ status: 'created', source: 'template' });
    expect(store.reports[0]?.model).toBeNull();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('overloaded'));

    const noKey = new FakeStore();
    expect(await runCoachForUser(USER, 'manual', { ...deps(noKey), generate: null })).toMatchObject(
      {
        source: 'template',
      },
    );
  });

  it('keuangan hanya diminta & dikirim bila includeFinance', async () => {
    const store = new FakeStore();
    store.users.set(USER, {
      profile,
      settings: {
        ...coachOn,
        coach: { ...coachOn.coach, includeFinance: true },
        finance: { payday: 25 },
      },
    });
    store.rows = {
      ...emptyRows(),
      finance: {
        pockets: [
          { id: POCKET, parent_id: null, name: 'Makan', is_archived: false, deleted_at: null },
        ],
        incomes: [
          {
            amount: 1_000_000,
            allocation: { [POCKET]: 1_000_000 },
            period_start: '2026-11-25',
            deleted_at: null,
          },
        ],
        expenses: [
          {
            pocket_id: POCKET,
            amount: 250_000,
            spent_at: '2026-12-01T05:00:00Z',
            deleted_at: null,
          },
        ],
        transfers: [],
      },
    };
    await runCoachForUser(USER, 'manual', deps(store));
    expect(store.queries[0]?.finance).toEqual({
      periodStart: '2026-11-25',
      fromInstant: '2026-11-24T17:00:00.000Z',
    });
    expect(store.reports[0]?.metrics.finance).toEqual({
      pockets: [{ name: 'Makan', percentUsed: 25, over: false }],
    });
  });
});

describe('runCoachCron', () => {
  it('memproses pengguna yang jatuh tempo; error satu pengguna tidak menghentikan yang lain', async () => {
    const store = new FakeStore();
    const OTHER = '10000000-0000-4000-8000-000000000002';
    store.users.set(OTHER, { profile, settings: coachOn });
    const original = store.loadRows.bind(store);
    store.loadRows = (q) =>
      q.userId === OTHER ? Promise.reject(new Error('db down')) : original(q);
    const summary = await runCoachCron(deps(store));
    expect(summary).toEqual({ checked: 2, created: 1, failed: 1 });
  });

  it(`berhenti setelah ${COACH_CRON_BATCH} laporan per putaran`, async () => {
    const store = new FakeStore();
    for (let i = 0; i < COACH_CRON_BATCH + 5; i += 1) {
      store.users.set(`20000000-0000-4000-8000-${String(i).padStart(12, '0')}`, {
        profile,
        settings: coachOn,
      });
    }
    const summary = await runCoachCron({ ...deps(store), generate: null });
    expect(summary.created).toBe(COACH_CRON_BATCH);
  });
});

describe('handleCoachRequest', () => {
  const req = (patch: Partial<Parameters<typeof handleCoachRequest>[0]> = {}) => ({
    method: 'POST',
    authorization: 'Bearer jwt-ok',
    cronSecret: null,
    ...patch,
  });

  it('pengguna: 201 lalu 409; JWT salah 401; tanpa opt-in 403; selain POST 405', async () => {
    const store = new FakeStore();
    expect((await handleCoachRequest(req(), deps(store))).status).toBe(201);
    expect((await handleCoachRequest(req(), deps(store))).status).toBe(409);
    expect(
      (await handleCoachRequest(req({ authorization: 'Bearer palsu' }), deps(store))).status,
    ).toBe(401);
    expect((await handleCoachRequest(req({ authorization: null }), deps(store))).status).toBe(401);
    expect((await handleCoachRequest(req({ method: 'GET' }), deps(store))).status).toBe(405);
    const off = new FakeStore();
    off.users.set(USER, { profile, settings: {} });
    expect(await handleCoachRequest(req(), deps(off))).toEqual({
      status: 403,
      body: { error: 'coach_disabled' },
    });
  });

  it('cron: rahasia wajib cocok; rahasia belum diatur = mode cron mati', async () => {
    const store = new FakeStore();
    expect((await handleCoachRequest(req({ cronSecret: 'salah' }), deps(store))).status).toBe(401);
    expect(
      (
        await handleCoachRequest(req({ cronSecret: 'x' }), {
          ...deps(store),
          expectedCronSecret: null,
        })
      ).status,
    ).toBe(401);
    expect(
      await handleCoachRequest(
        req({ cronSecret: 'rahasia-cron', authorization: null }),
        deps(store),
      ),
    ).toEqual({
      status: 200,
      body: { checked: 1, created: 1, failed: 0 },
    });
  });
});
