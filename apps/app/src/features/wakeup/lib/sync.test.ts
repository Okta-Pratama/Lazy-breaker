import { deterministicId, newId, wakeupSettingsSchema } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import type { WakeAlarmPort, WakePullResult } from '@lazy-breaker/platform';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runWakeSync, WAKE_CURSOR_KEY, type WakeSyncContext } from './sync';

const USER = '11111111-1111-4111-8111-111111111111';
const DEVICE = '44444444-4444-4444-8444-444444444444';
const ALARM = '77777777-7777-4777-8777-777777777777';
const NOW = new Date('2026-12-07T14:00:00.000Z'); // Senin 21:00 WIB
const TS = '2026-12-01T00:00:00.000Z';

let db: LazyBreakerDb;
let n = 0;

function fakeWake(pulls: Partial<WakePullResult>[] = []) {
  const queue = [...pulls];
  const pullLogs = vi.fn<WakeAlarmPort['pullLogs']>(() =>
    Promise.resolve({ logs: [], cursor: 'c1', ...queue.shift() }),
  );
  const applyConfig = vi.fn<WakeAlarmPort['applyConfig']>(() => Promise.resolve());
  const wake = { isSupported: () => true, pullLogs, applyConfig } as unknown as WakeAlarmPort;
  return { wake, pullLogs, applyConfig };
}

function context(wake: WakeAlarmPort): WakeSyncContext {
  const deps = { now: () => NOW.getTime(), newId, userId: () => USER };
  return {
    db,
    wake,
    repos: {
      logs: createRepository(db, 'wake_logs', deps),
      checkins: createRepository(db, 'checkins', deps),
    },
    userId: USER,
    deviceId: DEVICE,
    now: NOW,
    timeZone: 'Asia/Jakarta',
    settings: wakeupSettingsSchema.parse({}),
    occurrences: () => [],
  };
}

const log = (over: Record<string, unknown> = {}) => ({
  id: '33333333-3333-4333-8333-333333333333',
  alarmId: ALARM,
  scheduledFor: '2026-12-07T22:00:00.000Z',
  rangAt: '2026-12-07T22:00:00.000Z',
  dismissedAt: '2026-12-07T22:02:00.000Z',
  dismissedBy: 'challenge',
  snoozeCount: 0,
  challengeResults: [{ type: 'face', passed: true, seconds: 30, attempts: 1 }],
  ...over,
});

beforeEach(async () => {
  db = new LazyBreakerDb(`wake-sync-${++n}`);
  await db.open();
  await db.rows('wake_alarms').put({
    id: ALARM,
    user_id: USER,
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
    device_id: null,
    label: 'Kuliah pagi',
    time_mode: 'fixed',
    alarm_time: '05:00:00',
    repeat_days: [1, 2, 3, 4, 5],
    once_date: null,
    linked_event_id: null,
    linked_anchor: null,
    linked_prayer: null,
    offset_minutes: 0,
    sound: 'builtin:loud_1',
    volume_percent: 100,
    ramp_seconds: 0,
    vibrate: true,
    challenges: [{ type: 'face', holdSeconds: 3, requireEyesOpen: true }],
    challenge_mode: 'sequence',
    snooze_max: 0,
    snooze_minutes: 5,
    max_ring_minutes: 15,
    is_enabled: true,
  });
});

afterEach(async () => {
  await db.delete();
});

describe('runWakeSync', () => {
  it('mengirim konfigurasi sekali; tidak dikirim ulang bila tidak berubah', async () => {
    const { wake, applyConfig } = fakeWake();
    const first = await runWakeSync(context(wake));
    expect(first.applied).toBe(true);
    expect(applyConfig).toHaveBeenCalledTimes(1);
    expect(first.config.alarms[0]?.times[0]).toBe('2026-12-07T22:00:00.000Z');
    const second = await runWakeSync(context(wake));
    expect(second.applied).toBe(false);
    expect(applyConfig).toHaveBeenCalledTimes(1);
  });

  it('log native → wake_logs + check-in bangun; tarik ulang tidak menggandakan', async () => {
    const { wake, pullLogs } = fakeWake([{ logs: [log()], cursor: 'c2' }, { logs: [log()] }]);
    await runWakeSync(context(wake));
    expect(await db.kv.get(WAKE_CURSOR_KEY)).toEqual({ key: WAKE_CURSOR_KEY, value: 'c2' });
    await runWakeSync(context(wake));
    expect(pullLogs).toHaveBeenLastCalledWith('c2');

    const logs = await db.rows('wake_logs').toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      alarm_id: ALARM,
      device_id: DEVICE,
      dismissed_by: 'challenge',
    });
    const checkins = await db.rows('checkins').toArray();
    expect(checkins).toHaveLength(1);
    expect(checkins[0]).toMatchObject({
      id: deterministicId(['checkins', USER, 'wake', '', '2026-12-08']),
      source: 'wake',
      occurrence_date: '2026-12-08',
      status: 'done',
    });
  });

  it('pagi dengan dua alarm: check-in terbaik yang dipakai', async () => {
    const late = log({
      id: '33333333-3333-4333-8333-333333333334',
      scheduledFor: '2026-12-07T21:30:00.000Z',
      rangAt: '2026-12-07T21:30:00.000Z',
      dismissedAt: '2026-12-07T21:45:00.000Z',
    });
    const { wake } = fakeWake([{ logs: [log(), late] }]);
    await runWakeSync(context(wake));
    const checkins = await db.rows('checkins').toArray();
    expect(checkins.map((c) => c.status)).toEqual(['done']);
  });

  it('log tidak valid dilewati; log alarm yang sudah tidak ada disimpan tanpa alarm_id', async () => {
    const orphan = log({ alarmId: '88888888-8888-4888-8888-888888888888' });
    const { wake } = fakeWake([{ logs: [{ id: 'bukan-uuid' }, orphan] }]);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await runWakeSync(context(wake));
    warn.mockRestore();
    const logs = await db.rows('wake_logs').toArray();
    expect(logs.map((l) => l.alarm_id)).toEqual([null]);
  });

  it('alarm rapat tidak masuk riwayat bangun maupun check-in', async () => {
    const meeting = log({ alarmId: `meeting:${ALARM}`, dismissedBy: 'button' });
    const { wake } = fakeWake([{ logs: [meeting], cursor: 'c2' }]);
    await runWakeSync(context(wake));
    expect(await db.rows('wake_logs').count()).toBe(0);
    expect(await db.rows('checkins').count()).toBe(0);
  });
});
