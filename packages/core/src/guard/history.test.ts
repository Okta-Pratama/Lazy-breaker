import { describe, expect, it } from 'vitest';
import { defaultUserSettings } from '../schemas';
import {
  buildQuotaInput,
  grantedMinutesOn,
  guardOffMinutes,
  usedMinutesOn,
  type GuardHistory,
} from './history';

const U = '11111111-1111-4111-8111-111111111111';
const TYPE = '22222222-2222-4222-8222-222222222222';
const HARD = '33333333-3333-4333-8333-333333333333';
const OPTS = { timeZone: 'Asia/Jakarta', dayStart: '04:00:00' };
const settings = defaultUserSettings();

function session(startedAt: string, minutes: number, source: 'timer' | 'manual' = 'timer') {
  return {
    id: `${startedAt}-${source}`,
    activity_type_id: TYPE,
    source,
    started_at: startedAt,
    ended_at: new Date(Date.parse(startedAt) + minutes * 60_000).toISOString(),
    paused_seconds: 0,
    active_seconds: minutes * 60,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    note: null,
    focus_rating: null,
    deleted_at: null,
  } as const;
}

function history(overrides: Partial<GuardHistory> = {}): GuardHistory {
  return {
    sessions: [],
    types: [{ id: TYPE, is_productive: true, weight: 1, name: 'Belajar' }],
    ledger: [],
    usage: [],
    guardEvents: [],
    checkins: [],
    hardEventIds: new Set([HARD]),
    wakeLogs: [],
    ...overrides,
  };
}

const args = (h: GuardHistory) => ({
  userId: U,
  day: '2026-12-14', // Senin
  settings,
  ...OPTS,
  history: h,
});

describe('grantedMinutesOn / usedMinutesOn', () => {
  it('jumlah delta ledger hari itu (tanpa yang dihapus), minimal 0', () => {
    const ledger = [
      { ledger_date: '2026-12-14', delta_minutes: 60, deleted_at: null },
      { ledger_date: '2026-12-14', delta_minutes: 20, deleted_at: null },
      { ledger_date: '2026-12-14', delta_minutes: 99, deleted_at: '2026-12-14T01:00:00Z' },
      { ledger_date: '2026-12-13', delta_minutes: 40, deleted_at: null },
    ];
    expect(grantedMinutesOn(ledger, '2026-12-14')).toBe(80);
    expect(
      grantedMinutesOn([{ ledger_date: 'x', delta_minutes: -10, deleted_at: null }], 'x'),
    ).toBe(0);
  });

  it('pemakaian semua perangkat atau selain perangkat ini', () => {
    const usage = [
      { device_id: 'a', usage_date: '2026-12-14', foreground_seconds: 600 },
      { device_id: 'b', usage_date: '2026-12-14', foreground_seconds: 300 },
      { device_id: 'b', usage_date: '2026-12-13', foreground_seconds: 900 },
    ];
    expect(usedMinutesOn(usage, '2026-12-14')).toBe(15);
    expect(usedMinutesOn(usage, '2026-12-14', 'a')).toBe(5);
  });
});

describe('guardOffMinutes', () => {
  const range = { start: new Date('2026-12-13T21:00:00Z'), end: new Date('2026-12-14T21:00:00Z') };
  it('celah service dibunuh (gapSeconds) + dimatikan pengguna sampai menyala lagi', () => {
    const events = [
      {
        device_id: 'a',
        occurred_at: '2026-12-14T01:00:00Z',
        kind: 'service_stopped',
        details: { reason: 'killed', gapSeconds: 600 },
      },
      {
        device_id: 'a',
        occurred_at: '2026-12-14T05:00:00Z',
        kind: 'service_stopped',
        details: { reason: 'user' },
      },
      { device_id: 'a', occurred_at: '2026-12-14T05:40:00Z', kind: 'service_started', details: {} },
    ];
    expect(guardOffMinutes(events, range)).toBe(50);
  });

  it('dimatikan tanpa dinyalakan lagi dihitung sampai akhir hari; ditolak OS tidak dihitung', () => {
    const events = [
      {
        device_id: 'a',
        occurred_at: '2026-12-14T20:00:00Z',
        kind: 'service_stopped',
        details: { reason: 'user' },
      },
      {
        device_id: 'a',
        occurred_at: '2026-12-14T02:00:00Z',
        kind: 'service_stopped',
        details: { reason: 'start_not_allowed' },
      },
    ];
    expect(guardOffMinutes(events, range)).toBe(60);
  });

  it('celah yang tumpang tindih antar perangkat tidak dihitung ganda', () => {
    const events = [
      {
        device_id: 'a',
        occurred_at: '2026-12-14T01:00:00Z',
        kind: 'service_stopped',
        details: { reason: 'killed', gapSeconds: 3600 },
      },
      {
        device_id: 'b',
        occurred_at: '2026-12-14T01:30:00Z',
        kind: 'service_stopped',
        details: { reason: 'killed', gapSeconds: 3600 },
      },
    ];
    expect(guardOffMinutes(events, range)).toBe(90);
  });
});

describe('buildQuotaInput', () => {
  it('menit hari ini, manual berbobot, dan streak sampai kemarin', () => {
    const h = history({
      sessions: [
        session('2026-12-14T02:00:00Z', 60),
        session('2026-12-14T03:00:00Z', 30, 'manual'),
        // 3 hari sebelumnya mencapai target 180 menit.
        session('2026-12-13T01:00:00Z', 180),
        session('2026-12-12T01:00:00Z', 180),
        session('2026-12-11T01:00:00Z', 180),
        session('2026-12-09T01:00:00Z', 180),
      ],
    });
    const input = buildQuotaInput(args(h));
    expect(input.today).toMatchObject({
      weightedProductiveMinutes: 90,
      manualWeightedMinutes: 30,
      streakDays: 3,
    });
  });

  it('pengguna baru (belum ada sesi sebelum minggu ini) memakai minggu pertama ×1,00', () => {
    const h = history({ sessions: [session('2026-12-14T02:00:00Z', 30)] });
    expect(buildQuotaInput(args(h)).lastWeek).toBeNull();
  });

  it('sudah punya riwayat tapi minggu lalu kosong → rasio 0 (×0,50)', () => {
    const h = history({ sessions: [session('2026-11-25T02:00:00Z', 30)] });
    expect(buildQuotaInput(args(h)).lastWeek).toEqual({ weightedMinutes: 0, targetMinutes: 1260 });
  });

  it('minggu lalu: Σ menit berbobot vs target harian × 7; null bila adaptif mati', () => {
    const h = history({ sessions: [session('2026-12-08T01:00:00Z', 630)] }); // Selasa minggu lalu
    expect(buildQuotaInput(args(h)).lastWeek).toEqual({
      weightedMinutes: 630,
      targetMinutes: 1260,
    });
    const off = { ...settings, guard: { ...settings.guard, adaptiveWeekly: false } };
    expect(buildQuotaInput({ ...args(h), settings: off }).lastWeek).toBeNull();
  });

  it('bonus tidur dari check-in tidur semalam; bonus bangun dari tantangan ≤ 5 menit tanpa snooze', () => {
    const h = history({
      checkins: [
        {
          source: 'sleep',
          event_id: null,
          occurrence_date: '2026-12-13',
          status: 'done',
          deleted_at: null,
        },
      ],
      wakeLogs: [
        {
          scheduled_for: '2026-12-13T22:00:00Z',
          rang_at: '2026-12-13T22:00:00Z',
          dismissed_at: '2026-12-13T22:04:00Z',
          dismissed_by: 'challenge',
          snooze_count: 0,
        },
      ],
    });
    expect(buildQuotaInput(args(h)).today).toMatchObject({ sleepClean: true, wakeOnTime: true });
    const late = history({
      wakeLogs: [
        {
          scheduled_for: '2026-12-13T22:00:00Z',
          rang_at: '2026-12-13T22:00:00Z',
          dismissed_at: '2026-12-13T22:06:00Z',
          dismissed_by: 'challenge',
          snooze_count: 0,
        },
      ],
    });
    expect(buildQuotaInput(args(late)).today.wakeOnTime).toBe(false);
  });

  it('kejadian kemarin: sisa, darurat, kelebihan, event Wajib terlewat, Guard mati', () => {
    const h = history({
      ledger: [{ ledger_date: '2026-12-13', delta_minutes: 60, deleted_at: null }],
      usage: [{ device_id: 'a', usage_date: '2026-12-13', foreground_seconds: 75 * 60 }],
      guardEvents: [
        {
          device_id: 'a',
          occurred_at: '2026-12-13T10:00:00Z',
          kind: 'emergency_unlock',
          details: { grantMinutes: 5 },
        },
        {
          device_id: 'a',
          occurred_at: '2026-12-13T11:00:00Z',
          kind: 'service_stopped',
          details: { reason: 'killed', gapSeconds: 2400 },
        },
      ],
      checkins: [
        {
          source: 'event',
          event_id: HARD,
          occurrence_date: '2026-12-13',
          status: 'missed',
          deleted_at: null,
        },
        {
          source: 'event',
          event_id: 'other',
          occurrence_date: '2026-12-13',
          status: 'missed',
          deleted_at: null,
        },
      ],
    });
    expect(buildQuotaInput(args(h)).yesterday).toEqual({
      remainingMinutes: 0,
      sleepViolationMinutes: 0,
      emergencyMinutes: 5,
      overuseMinutes: 10,
      missedHardEvents: 1,
      guardOffMinutes: 40,
    });
  });

  it('kemarin tanpa baris ledger (aplikasi tidak dibuka): jatah = perkiraan dasar yang dipakai native', () => {
    // Native memakai nextDayBaseEstimate (= computeBase) untuk hari yang belum dihitung.
    const h = history({
      usage: [{ device_id: 'a', usage_date: '2026-12-13', foreground_seconds: 45 * 60 }],
    });
    const y = buildQuotaInput(args(h)).yesterday;
    expect(y?.overuseMinutes).toBe(0);
    expect(y?.remainingMinutes).toBe(15);
  });
});
