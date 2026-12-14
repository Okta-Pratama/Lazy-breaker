import { addDays, localTimeOf, parseClock } from '../time';

/** Jendela kunci dari jadwal/sholat/tidur; `start` inklusif, `end` eksklusif (ISO UTC). */
export interface LockWindow {
  start: string;
  end: string;
  mode: 'focus' | 'strict';
  title: string;
  reason: 'event' | 'prayer' | 'sleep';
}

/**
 * Keadaan yang dibutuhkan `decideBlock`. Bentuk ini sama persis dengan isi fixture bersama
 * (`packages/core/fixtures/guard-decisions.json`) dan dengan model `GuardState` di Kotlin.
 */
export interface GuardDecisionState {
  timezone: string;
  /** `HH:MM`; jam sebelum ini masih dihitung hari kemarin. */
  dayStartTime: string;
  limitedApps: ReadonlyArray<{ appId: string; dailyCapMinutes: number | null }>;
  alwaysAllowed: readonly string[];
  lockWindows: readonly LockWindow[];
  lazyLock: {
    enabled: boolean;
    checkTime: string;
    requiredMinutes: number;
    productiveMinutesSoFar: number;
    /** Kapan Lazy Lock dibuka hari ini (sesi ≥ syarat selesai); null = belum. */
    clearedAt: string | null;
  };
  activeSession: { activityName: string; startedAt: string; focusLock: boolean } | null;
  emergency: { enabled: boolean; maxPerDay: number; usedToday: number; activeUntil: string | null };
  quota: { grantedMinutes: number; usedMinutesOtherDevices: number };
  usage: { usedSecondsThisDevice: number; appSeconds: Readonly<Record<string, number>> };
  warnBeforeMinutes: readonly number[];
}

export type BlockReason =
  | 'schedule_strict'
  | 'schedule_focus'
  | 'lazy_lock'
  | 'session_focus'
  | 'quota_exhausted'
  | 'app_cap';

export type AllowReason = 'not_limited' | 'always_allowed' | 'emergency' | 'ok';

export type GuardDecision =
  | {
      action: 'allow';
      reason: AllowReason;
      emergencyAllowed: false;
      remainingSeconds: number | null;
    }
  | { action: 'warn'; reason: 'warn_threshold'; emergencyAllowed: false; remainingSeconds: number }
  | { action: 'block'; reason: BlockReason; emergencyAllowed: boolean; remainingSeconds: number };

/**
 * Keputusan blokir 04 §2.6, dengan urutan yang HARUS identik di Kotlin (DecisionEngine.kt).
 *
 * Tafsiran "darurat=ya": Akses Darurat yang masih berlaku membuka kunci focus, sesi fokus, kuota, dan
 * batas per aplikasi; strict dan Lazy Lock tetap mengunci. Langkah 6 di spesifikasi menjadi
 * pengecekan bersama sebelum setiap kunci yang boleh dibuka darurat.
 */
export function decideBlock(
  appId: string,
  nowIso: string,
  state: GuardDecisionState,
): GuardDecision {
  // 1. Pengecualian.
  if (state.alwaysAllowed.includes(appId)) {
    return {
      action: 'allow',
      reason: 'always_allowed',
      emergencyAllowed: false,
      remainingSeconds: null,
    };
  }
  const limited = state.limitedApps.find((app) => app.appId === appId);
  if (!limited) {
    return {
      action: 'allow',
      reason: 'not_limited',
      emergencyAllowed: false,
      remainingSeconds: null,
    };
  }

  const now = Date.parse(nowIso);
  const remaining =
    Math.round(state.quota.grantedMinutes * 60) -
    Math.round(state.quota.usedMinutesOtherDevices * 60) -
    state.usage.usedSecondsThisDevice;
  const emergencyActive =
    state.emergency.activeUntil !== null && now < Date.parse(state.emergency.activeUntil);
  const emergencyAvailable =
    state.emergency.enabled && state.emergency.usedToday < state.emergency.maxPerDay;
  const unlockable = (reason: BlockReason): GuardDecision =>
    emergencyActive
      ? {
          action: 'allow',
          reason: 'emergency',
          emergencyAllowed: false,
          remainingSeconds: remaining,
        }
      : {
          action: 'block',
          reason,
          emergencyAllowed: emergencyAvailable,
          remainingSeconds: remaining,
        };

  const activeWindows = state.lockWindows.filter(
    (w) => Date.parse(w.start) <= now && now < Date.parse(w.end),
  );
  // 2. Jadwal strict: tidak bisa dibuka apa pun.
  if (activeWindows.some((w) => w.mode === 'strict')) {
    return {
      action: 'block',
      reason: 'schedule_strict',
      emergencyAllowed: false,
      remainingSeconds: remaining,
    };
  }
  // 3. Jadwal focus.
  if (activeWindows.some((w) => w.mode === 'focus')) return unlockable('schedule_focus');
  // 4. Lazy Lock: hanya dibuka dengan sesi produktif, bukan darurat.
  if (lazyLockActive(nowIso, state)) {
    return {
      action: 'block',
      reason: 'lazy_lock',
      emergencyAllowed: false,
      remainingSeconds: remaining,
    };
  }
  // 5. Sesi produktif dengan kunci fokus.
  if (state.activeSession?.focusLock) return unlockable('session_focus');
  // 6–7. Kuota (darurat aktif membuka di dalam `unlockable`).
  if (remaining <= 0) return unlockable('quota_exhausted');
  // 8. Batas per aplikasi.
  if (
    limited.dailyCapMinutes !== null &&
    (state.usage.appSeconds[appId] ?? 0) >= limited.dailyCapMinutes * 60
  ) {
    return unlockable('app_cap');
  }
  if (emergencyActive) {
    return {
      action: 'allow',
      reason: 'emergency',
      emergencyAllowed: false,
      remainingSeconds: remaining,
    };
  }
  // 9. Peringatan.
  const warnAt = Math.max(0, ...state.warnBeforeMinutes) * 60;
  if (remaining <= warnAt) {
    return {
      action: 'warn',
      reason: 'warn_threshold',
      emergencyAllowed: false,
      remainingSeconds: remaining,
    };
  }
  // 10. Bebas.
  return { action: 'allow', reason: 'ok', emergencyAllowed: false, remainingSeconds: remaining };
}

/**
 * Lazy Lock (04 §2.5): aktif sejak `checkTime` lokal sampai akhir hari produktif (`dayStartTime`
 * berikutnya) bila menit produktif masih di bawah syarat dan belum dibuka hari ini.
 */
export function lazyLockActive(
  nowIso: string,
  state: Pick<GuardDecisionState, 'lazyLock' | 'timezone' | 'dayStartTime'>,
): boolean {
  const lock = state.lazyLock;
  if (!lock.enabled || lock.productiveMinutesSoFar >= lock.requiredMinutes) return false;
  const now = sinceDayStart(nowIso, state);
  if (lock.clearedAt !== null) {
    const cleared = sinceDayStart(lock.clearedAt, state);
    if (cleared.day === now.day) return false;
  }
  const checkMinutes = (parseClock(lock.checkTime) - parseClock(state.dayStartTime) + 1440) % 1440;
  return now.minutes >= checkMinutes;
}

/** Hari produktif + menit sejak `dayStartTime` untuk satu instan. */
function sinceDayStart(
  iso: string,
  state: Pick<GuardDecisionState, 'timezone' | 'dayStartTime'>,
): { day: string; minutes: number } {
  const local = localTimeOf(new Date(iso), state.timezone);
  const start = parseClock(state.dayStartTime);
  const shifted = local.minutes - start;
  if (shifted >= 0) return { day: local.day, minutes: shifted };
  return { day: addDays(local.day, -1), minutes: shifted + 1440 };
}
