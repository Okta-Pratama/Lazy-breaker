import { defaultUserSettings, deterministicId, newId, type Occurrence } from '@lazy-breaker/core';
import { createRepository, LazyBreakerDb } from '@lazy-breaker/db';
import type { GuardPort, GuardPullResult } from '@lazy-breaker/platform';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GUARD_CURSOR_KEY,
  lazyLockClearedAt,
  pullFromNative,
  runGuardSync,
  type GuardSyncContext,
} from './sync';

const USER = '11111111-1111-4111-8111-111111111111';
const DEVICE = '44444444-4444-4444-8444-444444444444';
const OTHER = '55555555-5555-4555-8555-555555555555';
const SPACE = '33333333-3333-4333-8333-333333333333';
const TYPE = '66666666-6666-4666-8666-666666666666';
const NOW = new Date('2026-12-14T07:00:00.000Z'); // 14:00 WIB
const TS = '2026-12-01T00:00:00.000Z';

let db: LazyBreakerDb;
let n = 0;

function fakeGuard(pull: Partial<GuardPullResult> = {}) {
  const pullUsage = vi.fn<GuardPort['pullUsage']>(() =>
    Promise.resolve({ usage: [], events: [], interruption: null, cursor: 'cursor-1', ...pull }),
  );
  const applyConfig = vi.fn<GuardPort['applyConfig']>(() => Promise.resolve());
  const guard = {
    isSupported: () => true,
    pullUsage,
    getProtectedApps: () => Promise.resolve(['com.google.android.dialer']),
    applyConfig,
  } as unknown as GuardPort;
  return { guard, pullUsage, applyConfig };
}

function context(guard: GuardPort, occurrences: Occurrence[] = []): GuardSyncContext {
  const deps = { now: () => NOW.getTime(), newId, userId: () => USER };
  return {
    db,
    guard,
    repos: {
      usage: createRepository(db, 'app_usage_daily', deps),
      events: createRepository(db, 'guard_events', deps),
      ledger: createRepository(db, 'quota_ledger', deps),
    },
    userId: USER,
    deviceId: DEVICE,
    now: NOW,
    timeZone: 'Asia/Jakarta',
    dayStart: '04:00',
    settings: defaultUserSettings(),
    occurrences: () => occurrences,
  };
}

const syncable = { user_id: USER, created_at: TS, updated_at: TS };

beforeEach(async () => {
  db = new LazyBreakerDb(`guard-sync-${++n}`);
  await db.open();
  await db.rows('activity_types').put({
    ...syncable,
    id: TYPE,
    slug: 'ngoding',
    name: 'Ngoding',
    icon: 'code',
    color: '#7C3AED',
    is_productive: true,
    weight: 1,
    position: 1,
    deleted_at: null,
  });
  await db.rows('guard_apps').bulkPut([
    {
      ...syncable,
      id: 'a1',
      device_id: DEVICE,
      app_id: 'com.mobile.legends',
      display_name: 'Mobile Legends',
      category: 'game',
      is_limited: true,
      daily_cap_minutes: null,
      deleted_at: null,
    },
    {
      ...syncable,
      id: 'a2',
      device_id: OTHER,
      app_id: 'com.other.device',
      display_name: 'Lain',
      category: 'game',
      is_limited: true,
      daily_cap_minutes: null,
      deleted_at: null,
    },
  ] as never);
});

afterEach(async () => {
  await db.delete();
});

describe('runGuardSync', () => {
  it('menyimpan pemakaian & event dari native tanpa menggandakan saat ditarik ulang', async () => {
    const pull = {
      usage: [
        { day: '2026-12-14', appId: 'com.mobile.legends', seconds: 600, launches: 2, blocked: 1 },
      ],
      events: [
        {
          id: '77777777-7777-4777-8777-777777777777',
          kind: 'blocked' as const,
          appId: 'com.mobile.legends',
          at: '2026-12-14T06:00:00.000Z',
          details: { reason: 'quota_exhausted' },
        },
      ],
    };
    const { guard, pullUsage } = fakeGuard(pull);
    await runGuardSync(context(guard));
    await runGuardSync(context(guard));
    const usage = await db.rows('app_usage_daily').toArray();
    expect(usage).toHaveLength(1);
    expect(usage[0]).toMatchObject({
      id: deterministicId(['app_usage_daily', DEVICE, '2026-12-14', 'com.mobile.legends']),
      foreground_seconds: 600,
      blocked_count: 1,
    });
    expect(await db.rows('guard_events').toArray()).toHaveLength(1);
    expect(pullUsage).toHaveBeenNthCalledWith(1, null);
    expect(pullUsage).toHaveBeenNthCalledWith(2, 'cursor-1');
    expect((await db.kv.get(GUARD_CURSOR_KEY))?.value).toBe('cursor-1');
  });

  it('menulis ledger hari ini & mengirim konfigurasi; tidak dikirim ulang bila sama', async () => {
    const { guard, applyConfig } = fakeGuard();
    const first = await runGuardSync(context(guard));
    expect(first.applied).toBe(true);
    expect(first.config.quota).toEqual({
      date: '2026-12-14',
      grantedMinutes: 60,
      usedMinutesOtherDevices: 0,
    });
    expect(first.config.limitedApps.map((a) => a.appId)).toEqual(['com.mobile.legends']);
    expect(first.config.alwaysAllowed).toContain('com.google.android.dialer');
    const base = await db
      .rows('quota_ledger')
      .get(deterministicId(['quota_ledger', USER, 'base', '2026-12-14']));
    expect(base?.delta_minutes).toBe(60);

    const second = await runGuardSync(context(guard));
    expect(second.applied).toBe(false);
    expect(applyConfig).toHaveBeenCalledTimes(1);
  });

  it('pemakaian perangkat lain mengurangi sisa, sesi berjalan dikirim dengan kunci fokus', async () => {
    await db.rows('app_usage_daily').put({
      ...syncable,
      id: 'u-other',
      device_id: OTHER,
      usage_date: '2026-12-14',
      app_id: 'com.x',
      foreground_seconds: 900,
      launches: 1,
      blocked_count: 0,
      is_limited: true,
    });
    await db.rows('activity_sessions').put({
      ...syncable,
      id: 's1',
      space_id: SPACE,
      device_id: null,
      activity_type_id: TYPE,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'timer',
      started_at: '2026-12-14T06:30:00.000Z',
      ended_at: null,
      paused_seconds: 0,
      active_seconds: null,
      note: null,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
      deleted_at: null,
    } as never);
    const { config } = await runGuardSync(context(fakeGuard().guard));
    expect(config.quota.usedMinutesOtherDevices).toBe(15);
    expect(config.activeSession).toEqual({
      activityName: 'Ngoding',
      startedAt: '2026-12-14T06:30:00.000Z',
      focusLock: true,
    });
  });

  it('meneruskan interupsi sesi dari native', async () => {
    const interruption = {
      at: NOW.toISOString(),
      appId: 'com.mobile.legends',
      sessionStartedAt: 'x',
    };
    const { interruption: got } = await runGuardSync(context(fakeGuard({ interruption }).guard));
    expect(got).toEqual(interruption);
  });

  it('rollover: sinkron berulang tetap satu baris (id inti = id repository)', async () => {
    await db.rows('quota_ledger').put({
      ...syncable,
      id: deterministicId(['quota_ledger', USER, 'base', '2026-12-13']),
      ledger_date: '2026-12-13',
      delta_minutes: 60,
      reason: 'base',
      ref_table: null,
      ref_id: null,
      note: null,
      created_by: 'engine',
      deleted_at: null,
    } as never);
    const { guard } = fakeGuard();
    const ctx = context(guard);
    const base = ctx.settings;
    ctx.settings = {
      ...base,
      guard: { ...base.guard, rollover: { enabled: true, maxMinutes: 30 } },
    };
    await runGuardSync(ctx);
    await runGuardSync(ctx);
    await runGuardSync(ctx);
    const rollover = (await db.rows('quota_ledger').toArray()).filter(
      (r) => r.reason === 'rollover' && r.ledger_date === '2026-12-14',
    );
    expect(rollover).toHaveLength(1);
    expect(rollover[0]).toMatchObject({
      id: deterministicId(['quota_ledger', USER, 'rollover', '2026-12-14']),
      delta_minutes: 30,
    });
  });

  it('tarikan ulang data yang sama (jendela tumpang tindih native) tidak menulis apa pun', async () => {
    const pull = {
      usage: [
        { day: '2026-12-14', appId: 'com.mobile.legends', seconds: 600, launches: 2, blocked: 1 },
      ],
      events: [
        {
          id: '88888888-8888-4888-8888-888888888888',
          kind: 'warning' as const,
          appId: 'com.mobile.legends',
          at: '2026-12-14T06:00:00.000Z',
          details: {},
        },
      ],
    };
    const { guard } = fakeGuard(pull);
    const ctx = context(guard);
    await pullFromNative(ctx);
    const before = [
      ...(await db.rows('app_usage_daily').toArray()),
      ...(await db.rows('guard_events').toArray()),
    ].map((r) => r.updated_at);
    const later = { ...ctx, repos: { ...ctx.repos } };
    const deps = { now: () => NOW.getTime() + 60_000, newId, userId: () => USER };
    later.repos.usage = createRepository(db, 'app_usage_daily', deps);
    later.repos.events = createRepository(db, 'guard_events', deps);
    await pullFromNative(later);
    const after = [
      ...(await db.rows('app_usage_daily').toArray()),
      ...(await db.rows('guard_events').toArray()),
    ].map((r) => r.updated_at);
    expect(after).toEqual(before);
  });
});

describe('lazyLockClearedAt', () => {
  const lock = {
    enabled: true,
    checkTime: '02:00',
    minProgressPercent: 30,
    unlockSessionMinutes: 25,
  };
  const type = { id: TYPE, is_productive: true } as never;
  const sessionEnding = (endedAt: string) =>
    ({
      activity_type_id: TYPE,
      ended_at: endedAt,
      active_seconds: 30 * 60,
      deleted_at: null,
    }) as never;

  it('jam cek sebelum awal hari (02:00, hari mulai 04:00) = dini hari berikutnya; sesi pagi tidak membuka', () => {
    const ctx = { timeZone: 'Asia/Jakarta', dayStart: '04:00', lock };
    // Sesi selesai 10:00 WIB tanggal 14 → sebelum jam cek (02:00 WIB tanggal 15).
    expect(
      lazyLockClearedAt([sessionEnding('2026-12-14T03:00:00.000Z')], [type], ctx, '2026-12-14'),
    ).toBeNull();
    // Sesi selesai 02:30 WIB tanggal 15 → setelah jam cek, masih hari produktif 14.
    expect(
      lazyLockClearedAt([sessionEnding('2026-12-14T19:30:00.000Z')], [type], ctx, '2026-12-14'),
    ).toBe('2026-12-14T19:30:00.000Z');
  });
});
