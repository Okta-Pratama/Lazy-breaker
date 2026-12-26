import { describe, expect, it } from 'vitest';
import type { AggregateSession } from '../productivity/aggregate';
import { makeWakeLog } from '../wakeup/test-helpers';
import { coachMetricsSchema, computeCoachMetrics, type CoachMetricsInput } from './metrics';
import { settingsWith, WIB, wib } from './test-helpers';

const NGODING = 'a0000000-0000-4000-8000-000000000001';
const MAIN = 'a0000000-0000-4000-8000-000000000002';
const DEVICE = 'd0000000-0000-4000-8000-000000000001';
const types = [
  { id: NGODING, is_productive: true, weight: 1, name: 'Ngoding' },
  { id: MAIN, is_productive: false, weight: 0, name: 'Main' },
];

let n = 0;
function session(
  day: string,
  from: string,
  minutes: number,
  extra: Partial<AggregateSession> = {},
): AggregateSession {
  n += 1;
  const start = wib(day, from);
  return {
    id: `s${n}`,
    activity_type_id: NGODING,
    source: 'timer',
    started_at: start.toISOString(),
    ended_at: new Date(start.getTime() + minutes * 60_000).toISOString(),
    paused_seconds: 0,
    active_seconds: minutes * 60,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    note: 'catatan rahasia yang tidak boleh terkirim',
    focus_rating: null,
    deleted_at: null,
    ...extra,
  };
}

function input(patch: Partial<CoachMetricsInput> = {}): CoachMetricsInput {
  return {
    ...WIB,
    now: wib('2026-12-13', '19:00'),
    settings: settingsWith({ productivity: { dailyTargetMinutes: 60 } }),
    sessions: [],
    types,
    ledger: [],
    usage: [],
    apps: [],
    guardEvents: [],
    checkins: [],
    wakeLogs: [],
    ...patch,
  };
}

describe('computeCoachMetrics', () => {
  it('produktivitas: total per hari, target, jenis, jam puncak, rating; minggu lalu tidak ikut', () => {
    const m = computeCoachMetrics(
      input({
        sessions: [
          session('2026-12-07', '09:00', 90, { focus_rating: 4 }),
          session('2026-12-08', '09:30', 60, { focus_rating: 5 }),
          session('2026-12-09', '20:00', 30),
          session('2026-12-09', '21:00', 45, { activity_type_id: MAIN }),
          session('2026-12-06', '09:00', 600), // Minggu lalu
          session('2026-12-10', '09:00', 120, { deleted_at: '2026-12-10T05:00:00Z' }),
        ],
      }),
    );
    expect(m.daysCovered).toBe(7);
    expect(m.productivity.totalMinutes).toBe(180);
    expect(m.productivity.daysTargetMet).toBe(2);
    expect(m.productivity.byDay.slice(0, 3).map((d) => d.minutes)).toEqual([90, 60, 30]);
    expect(m.productivity.byType).toEqual([
      { name: 'Ngoding', minutes: 180 },
      { name: 'Main', minutes: 45 },
    ]);
    expect(m.productivity.byHour[9]).toBe(90); // 09:00–10:00 (60) + 09:30–10:00 (30)
    expect(m.productivity.averageFocusRating).toBe(4.5);
    expect(m.productivity.streakBest).toBe(3); // streak memakai riwayat penuh: 6–8 Desember
    expect(JSON.stringify(m)).not.toContain('rahasia');
  });

  it('guard: jatah dari ledger, pemakaian per kategori; nama aplikasi hanya bila diizinkan', () => {
    const base = input({
      ledger: [
        { ledger_date: '2026-12-08', delta_minutes: 60, deleted_at: null },
        { ledger_date: '2026-12-08', delta_minutes: -10, deleted_at: null },
        { ledger_date: '2026-12-01', delta_minutes: 60, deleted_at: null },
      ],
      usage: [
        {
          device_id: DEVICE,
          usage_date: '2026-12-08',
          app_id: 'com.game',
          foreground_seconds: 1800,
          is_limited: true,
        },
        {
          device_id: DEVICE,
          usage_date: '2026-12-09',
          app_id: 'com.chat',
          foreground_seconds: 600,
          is_limited: true,
        },
        {
          device_id: DEVICE,
          usage_date: '2026-12-09',
          app_id: 'com.maps',
          foreground_seconds: 900,
          is_limited: false,
        },
      ],
      apps: [
        { app_id: 'com.game', display_name: 'Game Seru', category: 'game', deleted_at: null },
        { app_id: 'com.chat', display_name: 'Obrolan', category: 'chat', deleted_at: null },
      ],
      guardEvents: [
        { occurred_at: wib('2026-12-08', '20:00').toISOString(), kind: 'lazy_lock' },
        { occurred_at: wib('2026-12-08', '21:00').toISOString(), kind: 'quota_exhausted' },
        { occurred_at: wib('2026-12-08', '22:00').toISOString(), kind: 'quota_exhausted' },
        { occurred_at: wib('2026-12-09', '22:00').toISOString(), kind: 'emergency_unlock' },
      ],
    });
    const hidden = computeCoachMetrics(base);
    expect(hidden.guard).toMatchObject({
      grantedMinutes: 50,
      usedMinutes: 40,
      byCategory: [
        { category: 'game', minutes: 30 },
        { category: 'chat', minutes: 10 },
      ],
      byApp: null,
      lazyLocks: 1,
      emergencyUnlocks: 1,
      quotaExhaustedDays: 1,
    });
    expect(JSON.stringify(hidden)).not.toContain('Game Seru');

    const shared = computeCoachMetrics({
      ...base,
      settings: settingsWith({ coach: { shareAppNames: true } }),
    });
    expect(shared.guard.byApp).toEqual([
      { name: 'Game Seru', minutes: 30 },
      { name: 'Obrolan', minutes: 10 },
    ]);
  });

  it('check-in per sumber & status, bangun tepat waktu', () => {
    const m = computeCoachMetrics(
      input({
        checkins: [
          { source: 'prayer', occurrence_date: '2026-12-08', status: 'done', deleted_at: null },
          { source: 'prayer', occurrence_date: '2026-12-08', status: 'late', deleted_at: null },
          { source: 'event', occurrence_date: '2026-12-09', status: 'missed', deleted_at: null },
          {
            source: 'event',
            occurrence_date: '2026-12-09',
            status: 'done',
            deleted_at: '2026-12-09T01:00:00Z',
          },
          { source: 'wake', occurrence_date: '2026-12-01', status: 'done', deleted_at: null },
        ],
        wakeLogs: [
          makeWakeLog({
            scheduled_for: wib('2026-12-08', '05:00').toISOString(),
            rang_at: wib('2026-12-08', '05:00').toISOString(),
            dismissed_at: wib('2026-12-08', '05:02').toISOString(),
            dismissed_by: 'challenge',
            snooze_count: 0,
          }),
        ],
      }),
    );
    expect(m.checkins.total).toEqual({ done: 1, late: 1, missed: 1, skipped: 0 });
    expect(m.checkins.bySource.prayer).toEqual({ done: 1, late: 1, missed: 0, skipped: 0 });
    expect(m.checkins.bySource.wake.done).toBe(0);
    expect(m.wake).toEqual({ total: 1, onTime: 1, averageSecondsToWake: 120 });
  });

  it('keuangan hanya dengan opt-in terpisah, sebagai persen per pos', () => {
    const pockets = [
      { name: 'Makan', plan: 1_000_000, spent: 1_200_000 },
      { name: 'Transport', plan: 500_000, spent: 100_000 },
      { name: 'Kosong', plan: 0, spent: 0 },
    ];
    expect(computeCoachMetrics(input({ financePockets: pockets })).finance).toBeNull();
    const m = computeCoachMetrics(
      input({
        financePockets: pockets,
        settings: settingsWith({ coach: { includeFinance: true } }),
      }),
    );
    expect(m.finance).toEqual({
      pockets: [
        { name: 'Makan', percentUsed: 120, over: true },
        { name: 'Transport', percentUsed: 20, over: false },
      ],
    });
  });

  it('minggu berjalan hanya menghitung sampai hari ini; hasil selalu lolos skema', () => {
    const m = computeCoachMetrics(input({ now: wib('2026-12-10', '12:00') }));
    expect(m.daysCovered).toBe(4);
    expect(m.productivity.byDay.map((d) => d.day)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ]);
    expect(coachMetricsSchema.parse(m)).toEqual(m);
  });

  it('dibuat hari Senin: tujuh hari minggu sebelumnya, tanpa kerja hari Senin itu', () => {
    const m = computeCoachMetrics(
      input({
        now: wib('2026-12-14', '12:00'),
        sessions: [
          session('2026-12-13', '09:00', 60, { focus_rating: 3 }),
          session('2026-12-14', '09:00', 60, { focus_rating: 5 }),
        ],
      }),
    );
    expect(m).toMatchObject({ periodStart: '2026-12-07', daysCovered: 7 });
    expect(m.productivity).toMatchObject({ totalMinutes: 60, averageFocusRating: 3 });
    // Berturut-turutnya sampai saat laporan dibaca, jadi Senin yang sudah tercapai ikut.
    expect(m.productivity.streakCurrent).toBe(2);
  });
});
