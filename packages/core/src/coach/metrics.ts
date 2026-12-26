/**
 * Metrik mingguan AI Coach (04 §7): **hanya agregat**. Tidak ada judul kartu, catatan, isi buku,
 * atau daftar transaksi. Nama aplikasi hanya ikut bila `coach.shareAppNames`, Keuangan hanya bila
 * `coach.includeFinance` (12 §7). Angka di laporan selalu diambil dari sini, tidak dikarang AI.
 */
import { z } from 'zod';
import type { GuardEventLike, LedgerRowLike } from '../guard/history';
import { grantedMinutesOn } from '../guard/history';
import {
  dailyTotals,
  hourlyDistribution,
  productiveDay,
  streak,
  type AggregateSession,
  type AggregateType,
  type DayOptions,
} from '../productivity/aggregate';
import type { RowOf, UserSettings } from '../schemas';
import { wakeStats, type WakeLogRow } from '../wakeup/logs';
import { coachPeriod } from './period';

const minutes = z.number().int().min(0);
const statusCounts = z.object({
  done: minutes,
  late: minutes,
  missed: minutes,
  skipped: minutes,
});
export type StatusCounts = z.infer<typeof statusCounts>;

export const APP_CATEGORIES = ['game', 'social', 'video', 'chat', 'browser', 'other'] as const;

export const coachMetricsSchema = z.object({
  version: z.literal(1),
  periodStart: z.string(),
  periodEnd: z.string(),
  daysCovered: z.number().int().min(1).max(7),
  productivity: z.object({
    totalMinutes: minutes,
    weightedMinutes: minutes,
    dailyTargetMinutes: minutes,
    daysTargetMet: minutes,
    byDay: z.array(z.object({ day: z.string(), minutes, weightedMinutes: minutes })),
    byType: z.array(z.object({ name: z.string(), minutes })),
    /** Menit produktif per jam lokal 0–23 selama periode. */
    byHour: z.array(minutes).length(24),
    streakCurrent: minutes,
    streakBest: minutes,
    averageFocusRating: z.number().min(1).max(5).nullable(),
  }),
  guard: z.object({
    enabled: z.boolean(),
    baseDailyMinutes: minutes,
    minDailyMinutes: minutes,
    maxDailyMinutes: minutes,
    grantedMinutes: minutes,
    usedMinutes: minutes,
    byCategory: z.array(z.object({ category: z.enum(APP_CATEGORIES), minutes })),
    /** Hanya bila `shareAppNames`. */
    byApp: z.array(z.object({ name: z.string(), minutes })).nullable(),
    lazyLocks: minutes,
    emergencyUnlocks: minutes,
    quotaExhaustedDays: minutes,
  }),
  checkins: z.object({
    total: statusCounts,
    bySource: z.object({
      event: statusCounts,
      prayer: statusCounts,
      sleep: statusCounts,
      wake: statusCounts,
    }),
  }),
  wake: z.object({
    total: minutes,
    onTime: minutes,
    averageSecondsToWake: z.number().min(0).nullable(),
  }),
  /** Hanya bila `includeFinance`: persen terpakai per pos periode berjalan. */
  finance: z
    .object({
      pockets: z.array(z.object({ name: z.string(), percentUsed: minutes, over: z.boolean() })),
    })
    .nullable(),
});
export type CoachMetrics = z.infer<typeof coachMetricsSchema>;

export type CoachUsageRow = Pick<
  RowOf<'app_usage_daily'>,
  'device_id' | 'usage_date' | 'app_id' | 'foreground_seconds' | 'is_limited'
>;
export type CoachAppRow = Pick<
  RowOf<'guard_apps'>,
  'app_id' | 'display_name' | 'category' | 'deleted_at'
>;
export type CoachCheckinRow = Pick<
  RowOf<'checkins'>,
  'source' | 'occurrence_date' | 'status' | 'deleted_at'
>;

export interface CoachFinancePocket {
  name: string;
  plan: number;
  spent: number;
}

export interface CoachMetricsInput extends DayOptions {
  now: Date;
  settings: UserSettings;
  sessions: readonly AggregateSession[];
  types: readonly AggregateType[];
  ledger: readonly LedgerRowLike[];
  usage: readonly CoachUsageRow[];
  apps: readonly CoachAppRow[];
  guardEvents: readonly Pick<GuardEventLike, 'occurred_at' | 'kind'>[];
  checkins: readonly CoachCheckinRow[];
  wakeLogs: readonly WakeLogRow[];
  /** Diisi pemanggil hanya bila `includeFinance` (pos periode Keuangan berjalan). */
  financePockets?: readonly CoachFinancePocket[] | null;
}

const toMinutes = (seconds: number) => Math.round(seconds / 60);
const emptyCounts = (): StatusCounts => ({ done: 0, late: 0, missed: 0, skipped: 0 });

function topEntries(map: Map<string, number>, limit: number): Array<[string, number]> {
  return [...map.entries()]
    .filter(([, seconds]) => toMinutes(seconds) > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

export function computeCoachMetrics(input: CoachMetricsInput): CoachMetrics {
  const options: DayOptions = { timeZone: input.timeZone, dayStart: input.dayStart };
  const period = coachPeriod(input.now, options);
  const inPeriod = (day: string) => day >= period.start && day <= period.lastDay;
  const { productivity: prod, guard, coach } = input.settings;

  // Produktivitas
  const totals = dailyTotals(input.sessions, input.types, options);
  const target = prod.dailyTargetMinutes;
  const byDay = period.days.map((day) => {
    const total = totals.get(day);
    return {
      day,
      minutes: toMinutes(total?.seconds ?? 0),
      weightedMinutes: toMinutes(total?.weightedSeconds ?? 0),
    };
  });
  const typeName = new Map(input.types.map((t) => [t.id, t.name]));
  const byTypeSeconds = new Map<string, number>();
  for (const day of period.days) {
    for (const [typeId, seconds] of Object.entries(totals.get(day)?.byType ?? {})) {
      const name = typeName.get(typeId) ?? '?';
      byTypeSeconds.set(name, (byTypeSeconds.get(name) ?? 0) + seconds);
    }
  }
  const periodSessions = input.sessions.filter(
    (s) => s.deleted_at === null && inPeriod(productiveDay(s.started_at, options)),
  );
  const ratings = periodSessions.map((s) => s.focus_rating).filter((r): r is number => r !== null);
  const streaks = streak(totals, period.today, target);

  // Guard
  const appByid = new Map(
    input.apps.filter((a) => a.deleted_at === null).map((a) => [a.app_id, a]),
  );
  const usage = input.usage.filter((u) => u.is_limited && inPeriod(u.usage_date));
  const byCategorySeconds = new Map<string, number>();
  const byAppSeconds = new Map<string, number>();
  for (const row of usage) {
    const app = appByid.get(row.app_id);
    const category = app?.category ?? 'other';
    byCategorySeconds.set(
      category,
      (byCategorySeconds.get(category) ?? 0) + row.foreground_seconds,
    );
    const name = app?.display_name ?? row.app_id;
    byAppSeconds.set(name, (byAppSeconds.get(name) ?? 0) + row.foreground_seconds);
  }
  const events = input.guardEvents.filter((e) => inPeriod(productiveDay(e.occurred_at, options)));
  const count = (kind: string) => events.filter((e) => e.kind === kind).length;
  const exhaustedDays = new Set(
    events
      .filter((e) => e.kind === 'quota_exhausted')
      .map((e) => productiveDay(e.occurred_at, options)),
  );

  // Check-in & bangun
  const total = emptyCounts();
  const bySource = {
    event: emptyCounts(),
    prayer: emptyCounts(),
    sleep: emptyCounts(),
    wake: emptyCounts(),
  };
  for (const c of input.checkins) {
    if (c.deleted_at !== null || !inPeriod(c.occurrence_date)) continue;
    total[c.status] += 1;
    bySource[c.source][c.status] += 1;
  }
  const wake = wakeStats(
    // wake_logs hanya ditambah (tanpa deleted_at).
    input.wakeLogs.filter((l) => inPeriod(productiveDay(l.scheduled_for, options))),
  );

  const metrics: CoachMetrics = {
    version: 1,
    periodStart: period.start,
    periodEnd: period.end,
    daysCovered: period.days.length,
    productivity: {
      totalMinutes: byDay.reduce((sum, d) => sum + d.minutes, 0),
      weightedMinutes: byDay.reduce((sum, d) => sum + d.weightedMinutes, 0),
      dailyTargetMinutes: target,
      daysTargetMet:
        target > 0
          ? period.days.filter((day) => (totals.get(day)?.weightedSeconds ?? 0) >= target * 60)
              .length
          : 0,
      byDay,
      byType: topEntries(byTypeSeconds, 8).map(([name, seconds]) => ({
        name,
        minutes: toMinutes(seconds),
      })),
      byHour: hourlyDistribution(periodSessions, input.types, options).map(toMinutes),
      streakCurrent: streaks.current,
      streakBest: streaks.best,
      averageFocusRating:
        ratings.length > 0
          ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
          : null,
    },
    guard: {
      enabled: guard.enabled,
      baseDailyMinutes: guard.baseDailyMinutes,
      minDailyMinutes: guard.minDailyMinutes,
      maxDailyMinutes: guard.maxDailyMinutes,
      grantedMinutes: period.days.reduce(
        (sum, day) => sum + grantedMinutesOn(input.ledger, day),
        0,
      ),
      usedMinutes: toMinutes(usage.reduce((sum, u) => sum + u.foreground_seconds, 0)),
      byCategory: APP_CATEGORIES.map((category) => ({
        category,
        minutes: toMinutes(byCategorySeconds.get(category) ?? 0),
      })).filter((c) => c.minutes > 0),
      byApp: coach.shareAppNames
        ? topEntries(byAppSeconds, 5).map(([name, seconds]) => ({
            name,
            minutes: toMinutes(seconds),
          }))
        : null,
      lazyLocks: count('lazy_lock'),
      emergencyUnlocks: count('emergency_unlock'),
      quotaExhaustedDays: exhaustedDays.size,
    },
    checkins: { total, bySource },
    wake: {
      total: wake.total,
      onTime: wake.onTime,
      averageSecondsToWake:
        wake.averageSecondsToWake === null ? null : Math.round(wake.averageSecondsToWake),
    },
    finance:
      coach.includeFinance && input.financePockets
        ? {
            pockets: input.financePockets
              .filter((p) => p.plan > 0)
              .map((p) => ({
                name: p.name,
                percentUsed: Math.round((Math.max(0, p.spent) / p.plan) * 100),
                over: p.spent > p.plan,
              })),
          }
        : null,
  };
  return coachMetricsSchema.parse(metrics);
}
