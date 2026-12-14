import { deterministicId } from '../ids';
import type { GuardSettings } from '../schemas';
import type { LocalDay } from '../time';

/** Alasan baris yang dihitung mesin tiap hari (satu baris per hari per alasan, 02 §4). */
export type DailyReason =
  | 'base'
  | 'earned_productive'
  | 'bonus_wake'
  | 'bonus_sleep'
  | 'bonus_streak'
  | 'rollover'
  | 'penalty_sleep_violation'
  | 'penalty_overuse'
  | 'penalty_missed_event'
  | 'penalty_guard_off';

export interface LedgerEntry {
  id: string;
  ledger_date: LocalDay;
  delta_minutes: number;
  reason: DailyReason;
  /** Data mentah untuk layar "Kenapa?" (JSON); teksnya dibuat UI lewat i18n. */
  note: string | null;
  ref_table: null;
  ref_id: null;
  created_by: 'engine';
}

export interface WeekProgress {
  /** Σ menit produktif berbobot minggu lalu. */
  weightedMinutes: number;
  /** Σ target minggu lalu. */
  targetMinutes: number;
}

export interface QuotaInput {
  userId: string;
  day: LocalDay;
  settings: GuardSettings;
  /** Minggu (Senin–Minggu) sebelum minggu `day`; null = belum ada data. */
  lastWeek: WeekProgress | null;
  today: {
    weightedProductiveMinutes: number;
    /** Bagian dari total di atas yang berasal dari sesi `manual`. */
    manualWeightedMinutes: number;
    /** Alarm dimatikan lewat tantangan ≤ 5 menit setelah bunyi, tanpa snooze. */
    wakeOnTime: boolean;
    /** Semalam tanpa aplikasi terbatas di jendela tidur + check-in tidur. */
    sleepClean: boolean;
    /** Hari berturut-turut (sampai kemarin) yang mencapai target harian. */
    streakDays: number;
  };
  /** Kejadian kemarin; penaltinya diterapkan hari ini (04 §2.3). */
  yesterday: {
    remainingMinutes: number;
    sleepViolationMinutes: number;
    emergencyMinutes: number;
    overuseMinutes: number;
    missedHardEvents: number;
    guardOffMinutes: number;
  } | null;
}

/** Tabel pengali mingguan 04 §2.1 (batas bawah inklusif). */
const MULTIPLIERS: ReadonlyArray<readonly [minRatio: number, multiplier: number]> = [
  [1.3, 1.5],
  [1.0, 1.25],
  [0.7, 1.0],
  [0.4, 0.75],
  [0, 0.5],
];

const STREAK_MIN_DAYS = 3;
const MANUAL_CAP_MINUTES_DEFAULT = 120;
const GUARD_OFF_GRACE_MINUTES = 30;
const MAX_DELTA = 1440;

export function computeBase(
  lastWeek: WeekProgress | null,
  settings: GuardSettings,
): { minutes: number; multiplier: number; ratio: number | null } {
  const ratio =
    lastWeek && lastWeek.targetMinutes > 0
      ? lastWeek.weightedMinutes / lastWeek.targetMinutes
      : null;
  const multiplier =
    ratio === null ? 1 : (MULTIPLIERS.find(([min]) => ratio >= min - 1e-9)?.[1] ?? 0.5);
  const minutes = clamp(
    Math.round(settings.baseDailyMinutes * multiplier),
    settings.minDailyMinutes,
    settings.maxDailyMinutes,
  );
  return { minutes, multiplier, ratio };
}

/**
 * Baris ledger mesin untuk satu hari lokal. Murni & deterministik: dipanggil ulang kapan saja
 * (setiap sesi selesai, setelah sync) dan hasilnya di-upsert dengan id UUID v5 yang sama, sehingga
 * dua perangkat tidak pernah menggandakan baris. Bonus bernilai 0 tetap ditulis agar menimpa nilai
 * lama bila kondisinya berubah.
 */
export function computeDailyLedger(input: QuotaInput): LedgerEntry[] {
  const { settings, today, yesterday } = input;
  const base = computeBase(input.lastWeek, settings);
  const rows: LedgerEntry[] = [];
  const add = (reason: DailyReason, delta: number, note: Record<string, unknown> | null = null) => {
    rows.push({
      id: deterministicId(['quota_ledger', input.userId, reason, input.day]),
      ledger_date: input.day,
      delta_minutes: clamp(Math.round(delta), -MAX_DELTA, MAX_DELTA),
      reason,
      note: note ? JSON.stringify(note) : null,
      ref_table: null,
      ref_id: null,
      created_by: 'engine',
    });
  };

  add(
    'base',
    base.minutes,
    base.ratio === null ? null : { ratio: round2(base.ratio), multiplier: base.multiplier },
  );

  // Menit manual dibatasi agar "catat manual" tidak jadi jalan pintas menambah kuota (04 §2.2).
  const manualCap = settings.earn.manualCountCapMinutes ?? MANUAL_CAP_MINUTES_DEFAULT;
  const manual = Math.max(0, today.manualWeightedMinutes);
  const countable =
    Math.max(0, today.weightedProductiveMinutes - manual) + Math.min(manual, manualCap);
  const blocks = Math.floor(countable / settings.earn.blockMinutes);
  add(
    'earned_productive',
    Math.min(blocks * settings.earn.rewardMinutes, settings.earn.maxPerDay),
    { countableMinutes: Math.round(countable) },
  );

  add('bonus_wake', today.wakeOnTime ? settings.bonus.wakeOnTime : 0);
  add('bonus_sleep', today.sleepClean ? settings.bonus.sleepOnTime : 0);
  add(
    'bonus_streak',
    today.streakDays >= STREAK_MIN_DAYS ? (base.minutes * settings.bonus.streakPercent) / 100 : 0,
    { streakDays: today.streakDays },
  );

  if (settings.rollover.enabled && yesterday) {
    add(
      'rollover',
      Math.min(Math.max(0, yesterday.remainingMinutes), settings.rollover.maxMinutes),
    );
  }

  if (yesterday) {
    const penalties: Array<[DailyReason, number, Record<string, unknown>]> = [
      [
        'penalty_sleep_violation',
        yesterday.sleepViolationMinutes * settings.penalty.sleepViolationMultiplier,
        { minutes: yesterday.sleepViolationMinutes },
      ],
      [
        'penalty_overuse',
        yesterday.emergencyMinutes * settings.penalty.emergencyMultiplier +
          yesterday.overuseMinutes,
        { emergencyMinutes: yesterday.emergencyMinutes, overuseMinutes: yesterday.overuseMinutes },
      ],
      [
        'penalty_missed_event',
        yesterday.missedHardEvents * settings.penalty.missedHardEvent,
        { count: yesterday.missedHardEvents },
      ],
      [
        'penalty_guard_off',
        yesterday.guardOffMinutes > GUARD_OFF_GRACE_MINUTES ? settings.penalty.guardOff : 0,
        { minutes: yesterday.guardOffMinutes },
      ],
    ];
    // Batas pengaman: total penalti satu hari ≤ base hari itu (04 §2.3).
    let budget = base.minutes;
    for (const [reason, raw, note] of penalties) {
      const applied = Math.min(Math.max(0, Math.round(raw)), budget);
      budget -= applied;
      add(reason, applied === 0 ? 0 : -applied, note);
    }
  }

  return rows;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
