/**
 * Agregasi statistik produktivitas (05 §6). Semua dihitung di klien dari `activity_sessions`
 * lokal, sehingga statistik tetap jalan offline. Hari mengikuti batas hari pengguna (default
 * 04:00) seperti view `v_daily_productivity`: sesi dihitung ke hari lokal saat ia dimulai.
 */
import type { RowOf } from '../schemas';
import {
  addDays,
  dayOfWeek,
  localTimeOf,
  parseClock,
  timeZoneOffsetMinutes,
  type LocalDay,
} from '../time';
import { activeSeconds, elapsedSeconds } from './session';

export interface DayOptions {
  timeZone: string;
  /** `HH:MM[:SS]`, dari `profiles.day_start_time`. */
  dayStart: string;
}

export type AggregateSession = Pick<
  RowOf<'activity_sessions'>,
  | 'id'
  | 'activity_type_id'
  | 'source'
  | 'started_at'
  | 'ended_at'
  | 'paused_seconds'
  | 'active_seconds'
  | 'idle_seconds'
  | 'idle_kept_seconds'
  | 'note'
  | 'focus_rating'
  | 'deleted_at'
>;

export type AggregateType = Pick<
  RowOf<'activity_types'>,
  'id' | 'is_productive' | 'weight' | 'name'
>;

export type AggregateGoal = Pick<
  RowOf<'goals'>,
  'id' | 'activity_type_id' | 'period' | 'target_minutes' | 'is_active' | 'deleted_at'
>;

export interface DayTotal {
  day: LocalDay;
  /** Detik aktif jenis produktif. */
  seconds: number;
  /** Detik aktif jenis produktif × bobot jenis (dipakai target & skor). */
  weightedSeconds: number;
  /** Bagian `seconds` yang dicatat manual (untuk batas kuota). */
  manualSeconds: number;
  /** Bagian `weightedSeconds` yang dicatat manual (batas 120 menit di mesin kuota, 04 §2.2). */
  manualWeightedSeconds: number;
  /** Durasi kotor sesi produktif (untuk rasio aktif). */
  elapsedSeconds: number;
  sessions: number;
  /** Detik aktif per jenis, termasuk jenis non-produktif. */
  byType: Record<string, number>;
}

/** Hari lokal "produktif" sebuah instan, memakai batas hari pengguna. */
export function productiveDay(instant: Date | string, options: DayOptions): LocalDay {
  const { day, minutes } = localTimeOf(new Date(instant), options.timeZone);
  return minutes < parseClock(options.dayStart) ? addDays(day, -1) : day;
}

/** Senin dari minggu yang memuat `day`. */
export function weekStart(day: LocalDay): LocalDay {
  return addDays(day, -((dayOfWeek(day) + 6) % 7));
}

function emptyDay(day: LocalDay): DayTotal {
  return {
    day,
    seconds: 0,
    weightedSeconds: 0,
    manualSeconds: 0,
    manualWeightedSeconds: 0,
    elapsedSeconds: 0,
    sessions: 0,
    byType: {},
  };
}

function countable(session: AggregateSession, now: Date | string | undefined): boolean {
  return session.deleted_at === null && (session.ended_at !== null || now !== undefined);
}

function sessionActive(session: AggregateSession, now: Date | string): number {
  if (session.ended_at !== null && session.active_seconds !== null) return session.active_seconds;
  return activeSeconds(session, now);
}

/**
 * Total per hari lokal. Sesi berjalan hanya ikut bila `now` diberikan (cincin target yang hidup).
 */
export function dailyTotals(
  sessions: readonly AggregateSession[],
  types: readonly AggregateType[],
  options: DayOptions & { now?: Date | string },
): Map<LocalDay, DayTotal> {
  const typeById = new Map(types.map((t) => [t.id, t]));
  const totals = new Map<LocalDay, DayTotal>();
  for (const session of sessions) {
    if (!countable(session, options.now)) continue;
    const now = options.now ?? session.started_at;
    const day = productiveDay(session.started_at, options);
    const total = totals.get(day) ?? emptyDay(day);
    totals.set(day, total);
    const active = sessionActive(session, now);
    total.sessions += 1;
    total.byType[session.activity_type_id] = (total.byType[session.activity_type_id] ?? 0) + active;
    const type = typeById.get(session.activity_type_id);
    if (!type?.is_productive) continue;
    total.seconds += active;
    total.weightedSeconds += active * type.weight;
    total.elapsedSeconds += elapsedSeconds(session, now);
    if (session.source === 'manual') {
      total.manualSeconds += active;
      total.manualWeightedSeconds += active * type.weight;
    }
  }
  return totals;
}

export interface GoalProgress {
  goalId: string;
  activityTypeId: string | null;
  period: 'daily' | 'weekly';
  targetMinutes: number;
  doneMinutes: number;
  /** 0–1. */
  ratio: number;
}

function secondsOf(total: DayTotal | undefined, typeId: string | null): number {
  if (!total) return 0;
  return typeId === null ? total.seconds : (total.byType[typeId] ?? 0);
}

/** Progres target per jenis (atau total bila `activity_type_id` kosong), harian atau Senin–Minggu. */
export function goalProgress(
  goals: readonly AggregateGoal[],
  totals: ReadonlyMap<LocalDay, DayTotal>,
  today: LocalDay,
): GoalProgress[] {
  const monday = weekStart(today);
  return goals
    .filter((g) => g.is_active && g.deleted_at === null)
    .map((goal) => {
      const days =
        goal.period === 'daily' ? [today] : Array.from({ length: 7 }, (_, i) => addDays(monday, i));
      const seconds = days.reduce(
        (sum, d) => sum + secondsOf(totals.get(d), goal.activity_type_id),
        0,
      );
      const doneMinutes = Math.floor(seconds / 60);
      return {
        goalId: goal.id,
        activityTypeId: goal.activity_type_id,
        period: goal.period,
        targetMinutes: goal.target_minutes,
        doneMinutes,
        ratio: Math.min(1, doneMinutes / goal.target_minutes),
      };
    });
}

function metTarget(total: DayTotal | undefined, targetMinutes: number): boolean {
  return total !== undefined && total.weightedSeconds >= targetMinutes * 60;
}

/**
 * Streak = hari berturut-turut target harian (menit berbobot) tercapai. Hari ini yang belum
 * tercapai tidak memutus streak: hitungan mulai dari kemarin.
 */
export function streak(
  totals: ReadonlyMap<LocalDay, DayTotal>,
  today: LocalDay,
  targetMinutes: number,
): { current: number; best: number; todayMet: boolean } {
  if (targetMinutes <= 0) return { current: 0, best: 0, todayMet: false };
  const todayMet = metTarget(totals.get(today), targetMinutes);
  let current = 0;
  for (
    let day = todayMet ? today : addDays(today, -1);
    metTarget(totals.get(day), targetMinutes);
    day = addDays(day, -1)
  ) {
    current += 1;
  }
  const metDays = [...totals.values()]
    .filter((t) => t.day <= today && metTarget(t, targetMinutes))
    .map((t) => t.day)
    .sort();
  let best = 0;
  let run = 0;
  let previous: LocalDay | null = null;
  for (const day of metDays) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { current, best, todayMet };
}

export interface HeatmapCell {
  day: LocalDay;
  minutes: number;
  /** 0 = kosong, 1 < 50%, 2 < 100%, 3 < 150%, 4 ≥ 150% target. */
  level: 0 | 1 | 2 | 3 | 4;
}

function levelOf(minutes: number, targetMinutes: number): HeatmapCell['level'] {
  if (minutes <= 0) return 0;
  const ratio = targetMinutes > 0 ? minutes / targetMinutes : 1;
  if (ratio < 0.5) return 1;
  if (ratio < 1) return 2;
  if (ratio < 1.5) return 3;
  return 4;
}

/** Heatmap ala GitHub: `weeks` kolom Senin–Minggu berakhir di minggu ini; hari mendatang = null. */
export function heatmap(
  totals: ReadonlyMap<LocalDay, DayTotal>,
  today: LocalDay,
  targetMinutes: number,
  weeks = 12,
): (HeatmapCell | null)[][] {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(first, w * 7 + d);
      if (day > today) return null;
      const minutes = Math.floor((totals.get(day)?.weightedSeconds ?? 0) / 60);
      return { day, minutes, level: levelOf(minutes, targetMinutes) };
    }),
  );
}

const HOUR_MS = 3_600_000;

/**
 * Distribusi detik aktif produktif per jam lokal (0–23). Sesi yang melintasi jam dibagi
 * proporsional; jeda/idle diratakan karena waktunya tidak disimpan per jam.
 */
export function hourlyDistribution(
  sessions: readonly AggregateSession[],
  types: readonly AggregateType[],
  options: DayOptions,
): number[] {
  const productive = new Set(types.filter((t) => t.is_productive).map((t) => t.id));
  const bins = Array.from({ length: 24 }, () => 0);
  for (const session of sessions) {
    if (session.ended_at === null || session.deleted_at !== null) continue;
    if (!productive.has(session.activity_type_id)) continue;
    const start = Date.parse(session.started_at);
    const end = Date.parse(session.ended_at);
    if (end <= start) continue;
    const ratio = sessionActive(session, session.ended_at) / ((end - start) / 1000);
    for (let cursor = start; cursor < end;) {
      const offset = timeZoneOffsetMinutes(new Date(cursor), options.timeZone) * 60_000;
      const local = cursor + offset;
      const next = Math.min(end, (Math.floor(local / HOUR_MS) + 1) * HOUR_MS - offset);
      const hour = Math.floor(local / HOUR_MS) % 24;
      bins[hour] = (bins[hour] ?? 0) + ((next - cursor) / 1000) * ratio;
      cursor = next;
    }
  }
  return bins.map((s) => Math.round(s));
}

/** Rasio aktif = detik aktif ÷ durasi kotor; null bila belum ada sesi. */
export function activeRatio(days: readonly DayTotal[]): number | null {
  const elapsed = days.reduce((s, d) => s + d.elapsedSeconds, 0);
  if (elapsed === 0) return null;
  return days.reduce((s, d) => s + d.seconds, 0) / elapsed;
}

function csvCell(value: string | number | null): string {
  if (value === null) return '';
  let text = String(value);
  // Cegah injeksi formula saat CSV dibuka di Excel/Sheets.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function clockOf(instant: string, timeZone: string): string {
  const { minutes } = localTimeOf(new Date(instant), timeZone);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * Ekspor CSV sesi selesai. `headers` (9 kolom) datang dari i18n: tanggal, mulai, selesai, jenis,
 * sumber, menit aktif, menit jeda, catatan, rating fokus.
 */
export function sessionsToCsv(
  sessions: readonly AggregateSession[],
  types: readonly AggregateType[],
  options: DayOptions,
  headers: readonly string[],
): string {
  const names = new Map(types.map((t) => [t.id, t.name]));
  const rows = sessions
    .filter((s) => s.ended_at !== null && s.deleted_at === null)
    .sort((a, b) => a.started_at.localeCompare(b.started_at))
    .map((s) => {
      const ended = s.ended_at as string;
      return [
        productiveDay(s.started_at, options),
        clockOf(s.started_at, options.timeZone),
        clockOf(ended, options.timeZone),
        names.get(s.activity_type_id) ?? null,
        s.source,
        Math.round(sessionActive(s, ended) / 60),
        Math.round(s.paused_seconds / 60),
        s.note,
        s.focus_rating,
      ];
    });
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
