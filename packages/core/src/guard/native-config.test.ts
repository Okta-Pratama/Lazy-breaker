import { describe, expect, it } from 'vitest';
import { defaultUserSettings } from '../schemas';
import type { Occurrence } from '../schedule';
import { decideBlock } from './decide';
import {
  GUARD_CONFIG_VERSION,
  LAZY_BREAKER_APP_ID,
  buildGuardNativeConfig,
  guardNativeConfigSchema,
  toDecisionState,
  type GuardConfigInput,
} from './native-config';

const NOW = new Date('2026-12-14T07:00:00.000Z'); // 14:00 WIB
const settings = defaultUserSettings();

function occ(overrides: Partial<Occurrence>): Occurrence {
  return {
    key: 'e1:2026-12-14',
    eventId: 'e1',
    kind: 'class',
    title: 'Kuliah',
    date: '2026-12-14',
    start: new Date('2026-12-14T08:00:00.000Z'),
    end: new Date('2026-12-14T10:00:00.000Z'),
    priority: 1,
    guardMode: 'focus',
    category: 'kuliah',
    reminderOffsets: [],
    ...overrides,
  } as Occurrence;
}

function input(overrides: Partial<GuardConfigInput> = {}): GuardConfigInput {
  return {
    now: NOW,
    deviceId: 'dev-1',
    timezone: 'Asia/Jakarta',
    dayStartTime: '04:00:00',
    guard: settings.guard,
    dailyTargetMinutes: settings.productivity.dailyTargetMinutes,
    limitedApps: [
      {
        appId: 'com.mobile.legends',
        name: 'Mobile Legends',
        category: 'game',
        dailyCapMinutes: null,
      },
    ],
    protectedApps: ['com.google.android.dialer', 'com.google.android.apps.messaging'],
    quota: { date: '2026-12-14', grantedMinutes: 75, usedMinutesOtherDevices: 10 },
    nextDayBaseEstimate: 60,
    occurrences: [],
    productiveMinutesSoFar: 30,
    lazyLockClearedAt: null,
    emergencyUsedToday: 1,
    activeSession: null,
    ...overrides,
  };
}

describe('buildGuardNativeConfig (04 §3)', () => {
  it('menghasilkan konfigurasi yang lolos skema kontrak TS↔Kotlin', () => {
    const config = buildGuardNativeConfig(input());
    expect(guardNativeConfigSchema.parse(config)).toEqual(config);
    expect(config).toMatchObject({
      version: GUARD_CONFIG_VERSION,
      generatedAt: NOW.toISOString(),
      deviceId: 'dev-1',
      dayStartTime: '04:00',
      quota: { date: '2026-12-14', grantedMinutes: 75, usedMinutesOtherDevices: 10 },
      nextDayBaseEstimate: 60,
      emergency: { enabled: true, grantMinutes: 5, maxPerDay: 2, waitSeconds: 30, usedToday: 1 },
      warnBeforeMinutes: [5, 1],
    });
  });

  it('Lazy Lock: syarat = persen dari target harian (30% × 180 = 54)', () => {
    expect(buildGuardNativeConfig(input()).lazyLock).toEqual({
      enabled: true,
      checkTime: '20:00',
      requiredMinutes: 54,
      productiveMinutesSoFar: 30,
      unlockSessionMinutes: 25,
      clearedAt: null,
    });
  });

  it('alwaysAllowed selalu memuat Lazy Breaker, aplikasi terlindungi, dan pengaturan pengguna', () => {
    const { alwaysAllowed } = buildGuardNativeConfig(input());
    expect(alwaysAllowed).toEqual(
      expect.arrayContaining([
        LAZY_BREAKER_APP_ID,
        'com.google.android.dialer',
        'com.google.android.apps.messaging',
        ...settings.guard.alwaysAllowed,
      ]),
    );
    expect(new Set(alwaysAllowed).size).toBe(alwaysAllowed.length);
  });

  it('aplikasi terlindungi tidak pernah masuk limitedApps walau dipilih pengguna', () => {
    const config = buildGuardNativeConfig(
      input({
        limitedApps: [
          {
            appId: 'com.google.android.dialer',
            name: 'Telepon',
            category: 'other',
            dailyCapMinutes: null,
          },
          {
            appId: LAZY_BREAKER_APP_ID,
            name: 'Lazy Breaker',
            category: 'other',
            dailyCapMinutes: null,
          },
          { appId: 'com.mobile.legends', name: 'ML', category: 'game', dailyCapMinutes: 30 },
        ],
      }),
    );
    expect(config.limitedApps.map((a) => a.appId)).toEqual(['com.mobile.legends']);
  });

  it('lockWindows: hanya focus/strict dalam 48 jam, urut, dengan alasan event/prayer/sleep', () => {
    const config = buildGuardNativeConfig(
      input({
        occurrences: [
          occ({ key: 'none', guardMode: 'none' }),
          occ({
            key: 'sleep',
            kind: 'sleep',
            title: 'Tidur',
            guardMode: 'strict',
            start: new Date('2026-12-14T15:30:00.000Z'),
            end: new Date('2026-12-14T22:00:00.000Z'),
          }),
          occ({ key: 'prayer', kind: 'prayer', title: 'Ashar', guardMode: 'focus' }),
          occ({
            key: 'past',
            start: new Date('2026-12-14T04:00:00.000Z'),
            end: new Date('2026-12-14T05:00:00.000Z'),
          }),
          occ({
            key: 'far',
            start: new Date('2026-12-16T08:00:00.000Z'),
            end: new Date('2026-12-16T09:00:00.000Z'),
          }),
          occ({
            key: 'running',
            title: 'Sedang berlangsung',
            start: new Date('2026-12-14T06:00:00.000Z'),
            end: new Date('2026-12-14T07:30:00.000Z'),
          }),
        ],
      }),
    );
    expect(config.lockWindows).toEqual([
      {
        start: '2026-12-14T06:00:00.000Z',
        end: '2026-12-14T07:30:00.000Z',
        mode: 'focus',
        title: 'Sedang berlangsung',
        reason: 'event',
      },
      {
        start: '2026-12-14T08:00:00.000Z',
        end: '2026-12-14T10:00:00.000Z',
        mode: 'focus',
        title: 'Ashar',
        reason: 'prayer',
      },
      {
        start: '2026-12-14T15:30:00.000Z',
        end: '2026-12-14T22:00:00.000Z',
        mode: 'strict',
        title: 'Tidur',
        reason: 'sleep',
      },
    ]);
  });

  it('pengaturan darurat/lazy lock dimatikan ikut terkirim', () => {
    const guard = {
      ...settings.guard,
      lazyLock: { ...settings.guard.lazyLock, enabled: false },
      emergency: { ...settings.guard.emergency, enabled: false },
    };
    const config = buildGuardNativeConfig(input({ guard }));
    expect(config.lazyLock.enabled).toBe(false);
    expect(config.emergency.enabled).toBe(false);
  });

  it('skema menolak versi lain & bentuk rusak', () => {
    const config = buildGuardNativeConfig(input());
    expect(guardNativeConfigSchema.safeParse({ ...config, version: 99 }).success).toBe(false);
    expect(guardNativeConfigSchema.safeParse({ ...config, alwaysAllowed: 'x' }).success).toBe(
      false,
    );
  });
});

describe('toDecisionState', () => {
  it('menggabungkan config + keadaan runtime native menjadi input decideBlock', () => {
    const config = buildGuardNativeConfig(input());
    const state = toDecisionState(config, {
      emergencyActiveUntil: null,
      usedSecondsThisDevice: 3900,
      appSeconds: {},
    });
    // 75 − 10 = 65 menit = 3900 detik → habis.
    expect(decideBlock('com.mobile.legends', NOW.toISOString(), state)).toMatchObject({
      action: 'block',
      reason: 'quota_exhausted',
      remainingSeconds: 0,
    });
  });
});
