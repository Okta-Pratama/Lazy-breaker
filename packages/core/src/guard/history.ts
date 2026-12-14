import {
  dailyTotals,
  weekStart,
  type AggregateSession,
  type AggregateType,
  type DayTotal,
} from '../productivity/aggregate';
import type { UserSettings } from '../schemas';
import { addDays, zonedDateTimeToInstant, type LocalDay } from '../time';
import { computeBase, type QuotaInput } from './quota';

type Json = Record<string, unknown>;

export interface LedgerRowLike {
  ledger_date: string;
  delta_minutes: number;
  deleted_at: string | null;
}

export interface UsageRowLike {
  device_id: string;
  usage_date: string;
  foreground_seconds: number;
}

export interface GuardEventLike {
  device_id: string;
  occurred_at: string;
  kind: string;
  details: unknown;
}

export interface CheckinLike {
  source: string;
  event_id: string | null;
  occurrence_date: string;
  status: string;
  deleted_at: string | null;
}

export interface WakeLogLike {
  scheduled_for: string;
  rang_at: string | null;
  dismissed_at: string | null;
  dismissed_by: string | null;
  snooze_count: number;
}

/** Data mentah (dari repository) yang dibutuhkan mesin kuota. */
export interface GuardHistory {
  sessions: readonly AggregateSession[];
  types: readonly AggregateType[];
  ledger: readonly LedgerRowLike[];
  usage: readonly UsageRowLike[];
  guardEvents: readonly GuardEventLike[];
  checkins: readonly CheckinLike[];
  /** Id event berprioritas Wajib (priority 1). */
  hardEventIds: ReadonlySet<string>;
  wakeLogs: readonly WakeLogLike[];
}

const WAKE_ON_TIME_SECONDS = 5 * 60;

/** Jatah Waktu Santai satu hari = Σ delta ledger yang tidak dihapus (≥ 0). */
export function grantedMinutesOn(ledger: readonly LedgerRowLike[], day: LocalDay): number {
  const total = ledger
    .filter((r) => r.ledger_date === day && r.deleted_at === null)
    .reduce((sum, r) => sum + r.delta_minutes, 0);
  return Math.max(0, total);
}

/** Menit aplikasi terbatas yang dipakai pada `day`, opsional tanpa perangkat tertentu. */
export function usedMinutesOn(
  usage: readonly UsageRowLike[],
  day: LocalDay,
  excludeDeviceId?: string,
): number {
  const seconds = usage
    .filter((r) => r.usage_date === day && r.device_id !== excludeDeviceId)
    .reduce((sum, r) => sum + r.foreground_seconds, 0);
  return seconds / 60;
}

/**
 * Menit Guard mati dalam rentang (untuk `penalty_guard_off`, 04 §2.3): celah service yang dibunuh
 * HP (`gapSeconds`) dan masa dimatikan pengguna sampai `service_started` berikutnya di perangkat
 * yang sama. Penolakan OS saat boot tidak dihitung (bukan pilihan pengguna). Celah antarperangkat
 * yang tumpang tindih digabung supaya tidak terhitung ganda.
 */
export function guardOffMinutes(
  events: readonly GuardEventLike[],
  range: { start: Date; end: Date },
): number {
  const sorted = [...events].sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at));
  const intervals: Array<[number, number]> = [];
  sorted.forEach((event, index) => {
    if (event.kind !== 'service_stopped') return;
    const details = asJson(event.details);
    const start = Date.parse(event.occurred_at);
    if (details.reason === 'killed' && typeof details.gapSeconds === 'number') {
      intervals.push([start, start + details.gapSeconds * 1000]);
    } else if (details.reason === 'user') {
      const restart = sorted
        .slice(index + 1)
        .find((e) => e.device_id === event.device_id && e.kind === 'service_started');
      intervals.push([start, restart ? Date.parse(restart.occurred_at) : range.end.getTime()]);
    }
  });
  const clipped = intervals
    .map(
      ([s, e]) => [Math.max(s, range.start.getTime()), Math.min(e, range.end.getTime())] as const,
    )
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cursor = -Infinity;
  for (const [s, e] of clipped) {
    const from = Math.max(s, cursor);
    if (e > from) total += e - from;
    cursor = Math.max(cursor, e);
  }
  return Math.round(total / 60_000);
}

/** Rentang instan satu hari produktif (`dayStart` lokal s.d. `dayStart` esok). */
export function productiveDayRange(
  day: LocalDay,
  timeZone: string,
  dayStart: string,
): { start: Date; end: Date } {
  const clock = dayStart.slice(0, 5);
  return {
    start: zonedDateTimeToInstant(day, clock, timeZone),
    end: zonedDateTimeToInstant(addDays(day, 1), clock, timeZone),
  };
}

/**
 * Menyusun [QuotaInput] untuk `day` dari data mentah (04 §2.1–2.3). Murni, supaya bisa dites tanpa
 * database dan dipanggil ulang kapan saja (hasil ledger-nya idempoten).
 *
 * Catatan: `sleepViolationMinutes` = 0 karena jendela tidur `strict` selalu memblokir dan tidak
 * bisa dibuka darurat; pemakaian saat Guard mati sudah dihukum `penalty_guard_off`.
 */
export function buildQuotaInput(args: {
  userId: string;
  day: LocalDay;
  settings: UserSettings;
  timeZone: string;
  dayStart: string;
  history: GuardHistory;
}): QuotaInput {
  const { day, settings, history } = args;
  const options = { timeZone: args.timeZone, dayStart: args.dayStart };
  const totals = dailyTotals(history.sessions, history.types, options);
  const target = settings.productivity.dailyTargetMinutes;
  const today = totals.get(day);
  const yesterday = addDays(day, -1);

  return {
    userId: args.userId,
    day,
    settings: settings.guard,
    lastWeek: settings.guard.adaptiveWeekly ? lastWeekProgress(totals, day, target) : null,
    today: {
      weightedProductiveMinutes: (today?.weightedSeconds ?? 0) / 60,
      manualWeightedMinutes: (today?.manualWeightedSeconds ?? 0) / 60,
      wakeOnTime: wokeOnTime(
        history.wakeLogs,
        productiveDayRange(day, args.timeZone, args.dayStart),
      ),
      sleepClean: history.checkins.some(
        (c) =>
          c.deleted_at === null &&
          c.source === 'sleep' &&
          c.occurrence_date === yesterday &&
          c.status === 'done',
      ),
      streakDays: streakUntil(totals, yesterday, target),
    },
    yesterday: yesterdayFacts(
      args,
      yesterday,
      () =>
        // Hari tanpa ledger (aplikasi tidak dibuka): native memakai perkiraan dasar yang sama.
        computeBase(
          settings.guard.adaptiveWeekly ? lastWeekProgress(totals, yesterday, target) : null,
          settings.guard,
        ).minutes,
    ),
  };
}

function yesterdayFacts(
  args: { timeZone: string; dayStart: string; settings: UserSettings; history: GuardHistory },
  day: LocalDay,
  estimatedBase: () => number,
): NonNullable<QuotaInput['yesterday']> {
  const { history } = args;
  const range = productiveDayRange(day, args.timeZone, args.dayStart);
  const inRange = (iso: string) => {
    const t = Date.parse(iso);
    return t >= range.start.getTime() && t < range.end.getTime();
  };
  const hasLedger = history.ledger.some((r) => r.ledger_date === day && r.deleted_at === null);
  const granted = hasLedger ? grantedMinutesOn(history.ledger, day) : estimatedBase();
  const used = usedMinutesOn(history.usage, day);
  const emergencyMinutes = history.guardEvents
    .filter((e) => e.kind === 'emergency_unlock' && inRange(e.occurred_at))
    .reduce((sum, e) => {
      const grant = asJson(e.details).grantMinutes;
      return sum + (typeof grant === 'number' ? grant : args.settings.guard.emergency.grantMinutes);
    }, 0);
  return {
    remainingMinutes: Math.max(0, Math.round(granted - used)),
    sleepViolationMinutes: 0,
    emergencyMinutes,
    overuseMinutes: Math.max(0, Math.round(used - granted - emergencyMinutes)),
    missedHardEvents: history.checkins.filter(
      (c) =>
        c.deleted_at === null &&
        c.status === 'missed' &&
        c.occurrence_date === day &&
        c.event_id !== null &&
        history.hardEventIds.has(c.event_id),
    ).length,
    guardOffMinutes: guardOffMinutes(history.guardEvents, range),
  };
}

function lastWeekProgress(
  totals: ReadonlyMap<LocalDay, DayTotal>,
  day: LocalDay,
  dailyTarget: number,
): QuotaInput['lastWeek'] {
  const monday = weekStart(day);
  // Belum ada riwayat sebelum minggu ini = minggu pertama pemakaian → ×1,00 (04 §2.1).
  if (![...totals.keys()].some((d) => d < monday)) return null;
  let weighted = 0;
  for (let i = 7; i >= 1; i--) weighted += totals.get(addDays(monday, -i))?.weightedSeconds ?? 0;
  return { weightedMinutes: weighted / 60, targetMinutes: dailyTarget * 7 };
}

/** Hari berturut-turut target tercapai, berakhir tepat di `lastDay`. */
function streakUntil(totals: ReadonlyMap<LocalDay, DayTotal>, lastDay: LocalDay, target: number) {
  if (target <= 0) return 0;
  let count = 0;
  for (let d = lastDay; (totals.get(d)?.weightedSeconds ?? 0) / 60 >= target; d = addDays(d, -1)) {
    count += 1;
  }
  return count;
}

function wokeOnTime(logs: readonly WakeLogLike[], range: { start: Date; end: Date }): boolean {
  return logs.some((log) => {
    const at = Date.parse(log.scheduled_for);
    if (at < range.start.getTime() || at >= range.end.getTime()) return false;
    if (log.dismissed_by !== 'challenge' || log.snooze_count > 0) return false;
    if (log.dismissed_at === null) return false;
    const rang = Date.parse(log.rang_at ?? log.scheduled_for);
    return (Date.parse(log.dismissed_at) - rang) / 1000 <= WAKE_ON_TIME_SECONDS;
  });
}

function asJson(value: unknown): Json {
  return value !== null && typeof value === 'object' ? (value as Json) : {};
}
