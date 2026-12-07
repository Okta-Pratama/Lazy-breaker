import {
  activeRatio,
  addDays,
  dailyScore,
  dailyTotals,
  goalProgress,
  heatmap,
  hourlyDistribution,
  productiveDay,
  scheduleScoreParts,
  streak,
  weekSeries,
  type DailyScore,
  type DayOptions,
  type DayTotal,
  type GoalProgress,
  type HeatmapCell,
  type LocalDay,
  type RowOf,
  type WeekDay,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import {
  checkinIndex,
  computeAll,
  dayRange,
  useScheduleContext,
  useScheduleRows,
} from '@/features/schedule';
import { useActivityTypes, useGoals } from './hooks';
import { useNow } from './use-now';

type Session = RowOf<'activity_sessions'>;

/** Jam produktif dihitung dari 4 minggu terakhir, cukup untuk pola tanpa terlalu basi. */
const HOURLY_DAYS = 28;

export interface Stats {
  now: Date;
  today: LocalDay;
  options: DayOptions;
  targetMinutes: number;
  types: RowOf<'activity_types'>[];
  /** Sesi milik pengguna (bukan anggota ruang lain), termasuk yang berjalan. */
  sessions: Session[];
  todayTotal: DayTotal | undefined;
  todaySessions: Session[];
  todayScore: DailyScore;
  week: { days: WeekDay[]; metDays: number };
  /** Skor tiap hari minggu ini yang sudah dimulai (null = belum ada komponen). */
  weekScores: (number | null)[];
  averageScore: number | null;
  goals: GoalProgress[];
  streak: { current: number; best: number; todayMet: boolean };
  heatmap: (HeatmapCell | null)[][];
  hourly: number[];
  activeRatio: number | null;
}

/** Sesi milik pengguna yang belum dihapus (statistik, catatan waktu, waktu kartu). */
export function useMySessions(): Session[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return [];
    const rows = await db.rows('activity_sessions').where('user_id').equals(userId).toArray();
    return rows.filter((s) => s.deleted_at === null);
  }, [db, userId]);
}

/**
 * Semua angka layar Statistik & kartu Hari Ini (05 §5–6), dihitung dari data lokal supaya
 * tetap jalan offline. `undefined` = masih memuat.
 */
export function useStats(): Stats | undefined {
  const sessions = useMySessions();
  const types = useActivityTypes();
  const goals = useGoals();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow(60_000);

  return useMemo(() => {
    if (!sessions || !types || !goals || !rows || !ctx) return undefined;
    const options: DayOptions = { timeZone: ctx.timeZone, dayStart: ctx.dayStart };
    const targetMinutes = ctx.productivity.dailyTargetMinutes;
    const totals = dailyTotals(sessions, types, { ...options, now });
    const today = productiveDay(now, options);
    const week = weekSeries(totals, today, targetMinutes);

    // Skor per hari minggu ini: menit berbobot + check-in jadwal (Guard & Wake Up menyusul).
    const started = week.days.filter((d) => d.day <= today).map((d) => d.day);
    const first = started[0] ?? today;
    const span = {
      start: dayRange(first, options.timeZone, options.dayStart).start,
      end: dayRange(today, options.timeZone, options.dayStart).end,
    };
    const occurrences = computeAll(rows, ctx, span);
    const checkins = checkinIndex(rows.checkins);
    const scoreOf = (day: LocalDay): DailyScore => {
      const parts = scheduleScoreParts({
        occurrences: occurrences.filter((o) => o.date === day),
        checkins,
        now,
        prayerCheckins: ctx.productivity.prayerCheckins,
      });
      return dailyScore({
        productive: {
          weightedMinutes: (totals.get(day)?.weightedSeconds ?? 0) / 60,
          targetMinutes,
        },
        ...parts,
      });
    };
    const weekScores = started.map((day) => scoreOf(day).score);
    const scored = weekScores.filter((s): s is number => s !== null);

    const hourlyFrom = addDays(today, -(HOURLY_DAYS - 1));
    const recent = sessions.filter((s) => productiveDay(s.started_at, options) >= hourlyFrom);
    const lastWeek = Array.from({ length: 7 }, (_, i) => totals.get(addDays(today, -i))).filter(
      (d): d is DayTotal => d !== undefined,
    );

    return {
      now,
      today,
      options,
      targetMinutes,
      types,
      sessions,
      todayTotal: totals.get(today),
      todaySessions: sessions
        .filter((s) => productiveDay(s.started_at, options) === today)
        .sort((a, b) => b.started_at.localeCompare(a.started_at)),
      todayScore: scoreOf(today),
      week,
      weekScores,
      averageScore:
        scored.length > 0 ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null,
      goals: goalProgress(goals, totals, today),
      streak: streak(totals, today, targetMinutes),
      heatmap: heatmap(totals, today, targetMinutes),
      hourly: hourlyDistribution(recent, types, options),
      activeRatio: activeRatio(lastWeek),
    };
  }, [sessions, types, goals, rows, ctx, now]);
}
