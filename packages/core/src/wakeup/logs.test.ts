import { describe, expect, it } from 'vitest';
import {
  isWakeOnTime,
  toWakeLogRow,
  wakeCheckin,
  wakeLogRecordSchema,
  wakeStats,
  type WakeLogRecord,
} from './logs';
import { makeWakeLog } from './test-helpers';

const TZ = 'Asia/Jakarta';

describe('isWakeOnTime', () => {
  it('tantangan selesai ≤ 5 menit tanpa snooze', () => {
    expect(isWakeOnTime(makeWakeLog())).toBe(true);
    expect(isWakeOnTime(makeWakeLog({ dismissed_at: '2026-12-07T22:05:00Z' }))).toBe(true);
    expect(isWakeOnTime(makeWakeLog({ dismissed_at: '2026-12-07T22:05:01Z' }))).toBe(false);
    expect(isWakeOnTime(makeWakeLog({ snooze_count: 1 }))).toBe(false);
    expect(isWakeOnTime(makeWakeLog({ dismissed_by: 'fallback' }))).toBe(false);
    expect(isWakeOnTime(makeWakeLog({ dismissed_by: 'timeout' }))).toBe(false);
  });

  it('menghitung dari saat berbunyi; tanpa rang_at dari jadwal', () => {
    const late = makeWakeLog({
      rang_at: '2026-12-07T22:10:00Z',
      dismissed_at: '2026-12-07T22:13:00Z',
    });
    expect(isWakeOnTime(late)).toBe(true);
    expect(isWakeOnTime(makeWakeLog({ rang_at: null }))).toBe(true);
  });
});

describe('wakeCheckin', () => {
  it('done / late / missed pada tanggal lokal jadwal bunyi', () => {
    // 22:00Z 7 Des = 05:00 WIB 8 Des.
    expect(wakeCheckin(makeWakeLog(), TZ)).toEqual({
      occurrenceDate: '2026-12-08',
      status: 'done',
    });
    expect(wakeCheckin(makeWakeLog({ snooze_count: 2 }), TZ)?.status).toBe('late');
    expect(wakeCheckin(makeWakeLog({ dismissed_by: 'fallback' }), TZ)?.status).toBe('late');
    expect(wakeCheckin(makeWakeLog({ dismissed_by: 'timeout' }), TZ)?.status).toBe('missed');
  });

  it('alarm yang dibatalkan atau belum selesai tidak membuat check-in', () => {
    expect(wakeCheckin(makeWakeLog({ dismissed_by: 'cancelled' }), TZ)).toBeNull();
    expect(wakeCheckin(makeWakeLog({ dismissed_by: null, dismissed_at: null }), TZ)).toBeNull();
  });
});

describe('log dari native', () => {
  const record: WakeLogRecord = {
    id: '33333333-3333-4333-8333-333333333333',
    alarmId: '44444444-4444-4444-8444-444444444444',
    scheduledFor: '2026-12-07T22:00:00.000Z',
    rangAt: '2026-12-07T22:00:01.000Z',
    dismissedAt: '2026-12-07T22:03:00.000Z',
    dismissedBy: 'challenge',
    snoozeCount: 0,
    challengeResults: [{ type: 'face', passed: true, seconds: 12, attempts: 1 }],
  };

  it('divalidasi Zod lalu diubah ke baris wake_logs', () => {
    expect(wakeLogRecordSchema.parse(record)).toEqual(record);
    expect(() => wakeLogRecordSchema.parse({ ...record, dismissedBy: 'nyerah' })).toThrow();
    const row = toWakeLogRow(record, {
      userId: '00000000-0000-4000-8000-000000000001',
      deviceId: '11111111-1111-4111-8111-111111111111',
    });
    expect(row).toEqual({
      id: record.id,
      alarm_id: record.alarmId,
      device_id: '11111111-1111-4111-8111-111111111111',
      scheduled_for: record.scheduledFor,
      rang_at: record.rangAt,
      dismissed_at: record.dismissedAt,
      dismissed_by: 'challenge',
      snooze_count: 0,
      challenge_results: record.challengeResults,
    });
  });
});

describe('wakeStats', () => {
  it('rasio tepat waktu, rata-rata detik sampai bangun, tantangan tersulit', () => {
    const logs = [
      makeWakeLog({
        challenge_results: [
          { type: 'face', passed: true, seconds: 20, attempts: 1 },
          { type: 'math', passed: true, seconds: 100, attempts: 3 },
        ],
      }),
      makeWakeLog({
        dismissed_at: '2026-12-07T22:10:00Z',
        challenge_results: [{ type: 'math', passed: true, seconds: 400, attempts: 2 }],
      }),
      makeWakeLog({ dismissed_by: 'timeout', dismissed_at: '2026-12-07T22:15:00Z' }),
      makeWakeLog({ dismissed_by: 'cancelled' }),
    ];
    expect(wakeStats(logs)).toEqual({
      total: 3,
      onTime: 1,
      onTimeRatio: 1 / 3,
      averageSecondsToWake: (120 + 600) / 2,
      hardestChallenge: 'math',
      emergencies: 0,
    });
  });

  it('tanpa log', () => {
    expect(wakeStats([])).toEqual({
      total: 0,
      onTime: 0,
      onTimeRatio: null,
      averageSecondsToWake: null,
      hardestChallenge: null,
      emergencies: 0,
    });
  });
});

describe('darurat (About #167)', () => {
  it('bukan tepat waktu, bukan terlambat, dan dihitung terpisah', () => {
    const log = makeWakeLog({ dismissed_by: 'emergency' });
    expect(isWakeOnTime(log)).toBe(false);
    expect(wakeCheckin(log, TZ)).toBeNull();
    expect(wakeStats([log, makeWakeLog()])).toMatchObject({ total: 1, onTime: 1, emergencies: 1 });
  });
});
