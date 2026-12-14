import { z } from 'zod';
import type { Occurrence } from '../schedule';
import type { GuardSettings } from '../schemas';
import type { GuardDecisionState } from './decide';

/** Naikkan setiap bentuk konfigurasi berubah; Kotlin menolak versi yang tidak dikenalnya. */
export const GUARD_CONFIG_VERSION = 1;
/** Package Lazy Breaker sendiri (capacitor.config.ts `appId`); tidak pernah diblokir. */
export const LAZY_BREAKER_APP_ID = 'com.oktapratama.lazybreaker';
/** Panjang jadwal kunci yang dikirim ke native (04 §3). */
export const LOCK_WINDOW_HOURS = 48;

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const iso = z.iso.datetime({ offset: true });
const minutes = z.number().int().min(0).max(1440);

/** Kontrak TS ↔ Kotlin (04 §3). Kotlin memakai data class dengan nama field yang sama. */
export const guardNativeConfigSchema = z.object({
  version: z.literal(GUARD_CONFIG_VERSION),
  generatedAt: iso,
  deviceId: z.string().min(1),
  timezone: z.string().min(1),
  dayStartTime: clock,
  limitedApps: z.array(
    z.object({
      appId: z.string().min(1),
      name: z.string(),
      category: z.string(),
      dailyCapMinutes: minutes.nullable(),
    }),
  ),
  alwaysAllowed: z.array(z.string().min(1)),
  quota: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    grantedMinutes: minutes,
    usedMinutesOtherDevices: z.number().min(0),
  }),
  nextDayBaseEstimate: minutes,
  lockWindows: z.array(
    z.object({
      start: iso,
      end: iso,
      mode: z.enum(['focus', 'strict']),
      title: z.string(),
      reason: z.enum(['event', 'prayer', 'sleep']),
    }),
  ),
  lazyLock: z.object({
    enabled: z.boolean(),
    checkTime: clock,
    requiredMinutes: minutes,
    productiveMinutesSoFar: z.number().min(0),
    unlockSessionMinutes: minutes,
    clearedAt: iso.nullable(),
  }),
  emergency: z.object({
    enabled: z.boolean(),
    grantMinutes: minutes,
    maxPerDay: z.number().int().min(0),
    waitSeconds: z.number().int().min(0),
    usedToday: z.number().int().min(0),
  }),
  warnBeforeMinutes: z.array(minutes),
  activeSession: z
    .object({ activityName: z.string(), startedAt: iso, focusLock: z.boolean() })
    .nullable(),
});

export type GuardNativeConfig = z.infer<typeof guardNativeConfigSchema>;

export interface GuardConfigInput {
  now: Date;
  deviceId: string;
  timezone: string;
  /** `profiles.day_start_time` (`HH:MM[:SS]`). */
  dayStartTime: string;
  guard: GuardSettings;
  dailyTargetMinutes: number;
  /** Aplikasi terbatas perangkat ini (`guard_apps`, is_limited). */
  limitedApps: GuardNativeConfig['limitedApps'];
  /**
   * Aplikasi yang wajib selalu boleh, dideteksi native (telepon, SMS, peta) + bank pilihan pengguna.
   * Digabung dengan `guard.alwaysAllowed` dan Lazy Breaker sendiri (CLAUDE.md §9).
   */
  protectedApps: readonly string[];
  quota: GuardNativeConfig['quota'];
  nextDayBaseEstimate: number;
  /** Kejadian jadwal + sholat yang sudah dibuka (`expandOccurrences`, `computePrayerOccurrences`). */
  occurrences: readonly Occurrence[];
  productiveMinutesSoFar: number;
  lazyLockClearedAt: string | null;
  emergencyUsedToday: number;
  activeSession: GuardNativeConfig['activeSession'];
}

/** Konfigurasi lengkap untuk native (04 §3). Murni; native bekerja dengan ini walau WebView mati. */
export function buildGuardNativeConfig(input: GuardConfigInput): GuardNativeConfig {
  const { guard } = input;
  const alwaysAllowed = [
    ...new Set([LAZY_BREAKER_APP_ID, ...input.protectedApps, ...guard.alwaysAllowed]),
  ];
  const allowed = new Set(alwaysAllowed);
  const now = input.now.getTime();
  const horizon = now + LOCK_WINDOW_HOURS * 3600_000;

  const lockWindows = input.occurrences
    .filter(
      (o): o is Occurrence & { guardMode: 'focus' | 'strict' } =>
        o.guardMode !== 'none' && o.end.getTime() > now && o.start.getTime() < horizon,
    )
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((o) => ({
      start: o.start.toISOString(),
      end: o.end.toISOString(),
      mode: o.guardMode,
      title: o.title,
      reason:
        o.kind === 'prayer'
          ? ('prayer' as const)
          : o.kind === 'sleep'
            ? ('sleep' as const)
            : ('event' as const),
    }));

  return {
    version: GUARD_CONFIG_VERSION,
    generatedAt: input.now.toISOString(),
    deviceId: input.deviceId,
    timezone: input.timezone,
    dayStartTime: input.dayStartTime.slice(0, 5),
    limitedApps: input.limitedApps.filter((app) => !allowed.has(app.appId)),
    alwaysAllowed,
    quota: input.quota,
    nextDayBaseEstimate: input.nextDayBaseEstimate,
    lockWindows,
    lazyLock: {
      enabled: guard.lazyLock.enabled,
      checkTime: guard.lazyLock.checkTime,
      requiredMinutes: Math.ceil(
        (input.dailyTargetMinutes * guard.lazyLock.minProgressPercent) / 100,
      ),
      productiveMinutesSoFar: input.productiveMinutesSoFar,
      unlockSessionMinutes: guard.lazyLock.unlockSessionMinutes,
      clearedAt: input.lazyLockClearedAt,
    },
    emergency: {
      enabled: guard.emergency.enabled,
      grantMinutes: guard.emergency.grantMinutes,
      maxPerDay: guard.emergency.maxPerDay,
      waitSeconds: guard.emergency.waitSeconds,
      usedToday: input.emergencyUsedToday,
    },
    warnBeforeMinutes: [...guard.warnBeforeMinutes],
    activeSession: input.activeSession,
  };
}

/** Keadaan yang hanya diketahui native (detik pemakaian, darurat aktif). */
export interface GuardRuntime {
  emergencyActiveUntil: string | null;
  usedSecondsThisDevice: number;
  appSeconds: Readonly<Record<string, number>>;
}

/** Config + runtime → input `decideBlock`. Kotlin melakukan penggabungan yang sama. */
export function toDecisionState(
  config: GuardNativeConfig,
  runtime: GuardRuntime,
): GuardDecisionState {
  return {
    timezone: config.timezone,
    dayStartTime: config.dayStartTime,
    limitedApps: config.limitedApps.map(({ appId, dailyCapMinutes }) => ({
      appId,
      dailyCapMinutes,
    })),
    alwaysAllowed: config.alwaysAllowed,
    lockWindows: config.lockWindows,
    lazyLock: {
      enabled: config.lazyLock.enabled,
      checkTime: config.lazyLock.checkTime,
      requiredMinutes: config.lazyLock.requiredMinutes,
      productiveMinutesSoFar: config.lazyLock.productiveMinutesSoFar,
      clearedAt: config.lazyLock.clearedAt,
    },
    activeSession: config.activeSession,
    emergency: {
      enabled: config.emergency.enabled,
      maxPerDay: config.emergency.maxPerDay,
      usedToday: config.emergency.usedToday,
      activeUntil: runtime.emergencyActiveUntil,
    },
    quota: {
      grantedMinutes: config.quota.grantedMinutes,
      usedMinutesOtherDevices: config.quota.usedMinutesOtherDevices,
    },
    usage: { usedSecondsThisDevice: runtime.usedSecondsThisDevice, appSeconds: runtime.appSeconds },
    warnBeforeMinutes: config.warnBeforeMinutes,
  };
}
