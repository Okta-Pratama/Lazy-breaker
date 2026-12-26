import {
  activeRatio,
  addDays,
  dailyScore,
  dailyTotals,
  focusHours,
  focusPeriod,
  focusRating,
  goalProgress,
  habitScoreParts,
  heatmap,
  PATTERN_DAYS,
  productiveDay,
  scheduleScoreParts,
  streak,
  weekStart,
  type DailyScore,
  type DayOptions,
  type FocusHours,
  type FocusPeriod,
  type GoalProgress,
  type HeatmapCell,
  type LocalDay,
  type RowOf,
  type ScoreInput,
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
import { useAllTypes, useGoals } from './hooks';
import { useNow } from './use-now';

type Session = RowOf<'activity_sessions'>;

export interface Stats {
  today: LocalDay;
  options: DayOptions;
  targetMinutes: number;
  /** Termasuk jenis yang sudah dihapus: waktunya tetap dihitung. */
  types: RowOf<'activity_types'>[];
  /** Sesi milik pengguna (bukan anggota ruang lain), termasuk yang berjalan. */
  sessions: Session[];
  /** Menit hari ini yang dihitung untuk target. */
  todayMinutes: number;
  /** Tujuh hari terakhir, termasuk hari ini. */
  recent: FocusPeriod;
  /** Senin sampai Minggu sebelum minggu ini. */
  lastWeek: FocusPeriod;
  score: DailyScore;
  /** Bahan skornya, supaya tiap bagian bisa menyebut kejadiannya dan bukan hanya angkanya. */
  scoreInput: ScoreInput;
  /** Tujuh hari sebelum hari ini; `null` = belum ada catatannya. */
  averageScore: number | null;
  goals: GoalProgress[];
  streak: { current: number; best: number; todayMet: boolean };
  heatmap: (HeatmapCell | null)[][];
  hours: FocusHours;
  rating: number | null;
  /** Jeda tiap jam selama empat minggu terakhir. */
  breakMinutes: number | null;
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

/** Catatan alarm dan kunci aplikasi untuk skor. */
function useHabitRows() {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    const [wakeLogs, ledger, usage] = await Promise.all([
      db.rows('wake_logs').toArray(),
      db.rows('quota_ledger').toArray(),
      db.rows('app_usage_daily').toArray(),
    ]);
    const mine = <T extends { user_id: string }>(rows: T[]) =>
      rows.filter((r) => r.user_id === userId);
    return { wakeLogs: mine(wakeLogs), ledger: mine(ledger), usage: mine(usage) };
  }, [db, userId]);
}

/**
 * Semua angka halaman Perkembangan & kartu Hari Ini (05 §5–6), dihitung dari data lokal supaya
 * tetap jalan offline. `undefined` = masih memuat.
 */
export function useStats(): Stats | undefined {
  const sessions = useMySessions();
  const types = useAllTypes();
  const goals = useGoals();
  const habits = useHabitRows();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow(60_000);

  return useMemo(() => {
    if (!sessions || !types || !goals || !habits || !rows || !ctx) return undefined;
    const options: DayOptions = { timeZone: ctx.timeZone, dayStart: ctx.dayStart };
    const targetMinutes = ctx.productivity.dailyTargetMinutes;
    const totals = dailyTotals(sessions, types, { ...options, now });
    const today = productiveDay(now, options);
    const startOf = (day: LocalDay) => dayRange(day, options.timeZone, options.dayStart).start;
    const lastSunday = addDays(weekStart(today), -1);
    const period = (lastDay: LocalDay, until: Date) =>
      focusPeriod({ ...options, sessions, types, totals, lastDay, until, targetMinutes });

    const before = Array.from({ length: 7 }, (_, i) => addDays(today, -(i + 1)));
    const occurrences = computeAll(rows, ctx, {
      start: startOf(addDays(today, -7)),
      end: startOf(addDays(today, 1)),
    });
    const checkins = checkinIndex(rows.checkins);
    const scoreInputOf = (day: LocalDay): ScoreInput => ({
      productive: {
        weightedMinutes: (totals.get(day)?.weightedSeconds ?? 0) / 60,
        targetMinutes,
      },
      ...scheduleScoreParts({
        occurrences: occurrences.filter((o) => o.date === day),
        checkins,
        now,
        prayerCheckins: ctx.productivity.prayerCheckins,
      }),
      ...habitScoreParts({ ...options, ...habits, day }),
    });
    const scoreInput = scoreInputOf(today);
    // Hari sebelum catatan pertama bukan hari yang gagal, jadi tidak ikut dirata-rata.
    const firstDay = [...totals.keys()].sort()[0] ?? today;
    const scores = before
      .filter((day) => day >= firstDay)
      .flatMap((day) => dailyScore(scoreInputOf(day)).score ?? []);

    const patternFrom = addDays(today, 1 - PATTERN_DAYS);
    const pattern = [...totals.values()].filter((d) => d.day >= patternFrom);
    const active = activeRatio(pattern);
    const living = new Set(types.filter((x) => x.deleted_at === null).map((x) => x.id));

    return {
      today,
      options,
      targetMinutes,
      types,
      sessions,
      todayMinutes: Math.floor((totals.get(today)?.weightedSeconds ?? 0) / 60),
      recent: period(today, now),
      lastWeek: period(lastSunday, startOf(addDays(lastSunday, 1))),
      score: dailyScore(scoreInput),
      scoreInput,
      averageScore:
        scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      goals: goalProgress(
        goals.filter((g) => g.activity_type_id === null || living.has(g.activity_type_id)),
        totals,
        today,
      ),
      streak: streak(totals, today, targetMinutes),
      heatmap: heatmap(totals, today, targetMinutes),
      hours: focusHours(sessions, types, options, today),
      rating:
        focusRating(sessions.filter((s) => productiveDay(s.started_at, options) >= patternFrom))
          ?.average ?? null,
      breakMinutes: active === null ? null : Math.round((1 - active) * 60),
    };
  }, [sessions, types, goals, habits, rows, ctx, now]);
}
