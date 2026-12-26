/**
 * Angka halaman Perkembangan (05 §6): tujuh hari terakhir atau minggu lalu, peta 12 minggu, dan jam
 * fokus. Menit dibulatkan ke bawah seperti di catatan waktu, supaya angka yang sama tidak tertulis
 * berbeda di dua halaman.
 */
import { addDays, daysBetween, localTimeOf, zonedDateTimeToInstant, type LocalDay } from '../time';
import {
  clockOf,
  dailyTotals,
  hourlyDistribution,
  productiveDay,
  weekStart,
  type AggregateSession,
  type AggregateType,
  type DayOptions,
  type DayTotal,
} from './aggregate';

const WEEK = 7;
/** Pola jam dihitung dari empat minggu: cukup untuk pola, tidak terlalu basi. */
export const PATTERN_DAYS = 28;

export interface FocusDay {
  day: LocalDay;
  /** Menit tiap jenis, termasuk yang tidak dihitung. */
  byType: Record<string, number>;
  /** Menit jenis yang dihitung, apa adanya. */
  minutes: number;
  /** Menit untuk target: tiap jenis dikali nilainya. */
  counted: number;
  /** Target hari itu tercapai. */
  met: boolean;
}

export interface FocusPeriod {
  days: FocusDay[];
  /** Jumlah `days[].minutes`. */
  minutes: number;
  metDays: number;
  /** Terbanyak dulu, termasuk jenis yang tidak dihitung. */
  byType: { typeId: string; minutes: number }[];
  /** Menit tujuh hari sebelumnya. `null` = belum ada catatan sebelum rentang ini. */
  before: number | null;
}

const toMinutes = (seconds: number) => Math.floor(seconds / 60);
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

function focusDay(day: LocalDay, total: DayTotal | undefined, targetMinutes: number): FocusDay {
  const weighted = total?.weightedSeconds ?? 0;
  return {
    day,
    byType: Object.fromEntries(
      Object.entries(total?.byType ?? {}).map(([id, seconds]) => [id, toMinutes(seconds)]),
    ),
    minutes: toMinutes(total?.seconds ?? 0),
    counted: toMinutes(weighted),
    met: targetMinutes > 0 && weighted >= targetMinutes * 60,
  };
}

/** Tujuh hari yang berakhir di `lastDay`, dibandingkan dengan tujuh hari sebelumnya. */
export function focusPeriod(
  input: DayOptions & {
    sessions: readonly AggregateSession[];
    types: readonly AggregateType[];
    /** `dailyTotals` dari sesi yang sama, termasuk yang sedang berjalan. */
    totals: ReadonlyMap<LocalDay, DayTotal>;
    lastDay: LocalDay;
    /** Saat ini, atau akhir `lastDay` bila harinya sudah lewat. */
    until: Date;
    targetMinutes: number;
  },
): FocusPeriod {
  const { totals, lastDay, targetMinutes } = input;
  const first = addDays(lastDay, 1 - WEEK);
  const days = Array.from({ length: WEEK }, (_, i) => {
    const day = addDays(first, i);
    return focusDay(day, totals.get(day), targetMinutes);
  });
  const seconds = new Map<string, number>();
  for (const { day } of days) {
    for (const [typeId, value] of Object.entries(totals.get(day)?.byType ?? {})) {
      seconds.set(typeId, (seconds.get(typeId) ?? 0) + value);
    }
  }
  return {
    days,
    minutes: sum(days.map((d) => d.minutes)),
    metDays: days.filter((d) => d.met).length,
    byType: [...seconds]
      .map(([typeId, value]) => ({ typeId, minutes: toMinutes(value) }))
      .filter((t) => t.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes),
    before: [...totals.keys()].some((day) => day < first) ? minutesBefore(input, first) : null,
  };
}

/**
 * Tujuh hari sebelum `first`. Hari terakhirnya hanya sampai jam yang sama dengan sekarang: siang ini
 * belum selesai, jadi membandingkannya dengan hari yang penuh selalu terlihat turun.
 */
function minutesBefore(input: Parameters<typeof focusPeriod>[0], first: LocalDay): number {
  const last = addDays(first, -1);
  const full = Array.from({ length: WEEK - 1 }, (_, i) => addDays(last, -(i + 1)));
  const { day, minutes } = localTimeOf(input.until, input.timeZone);
  const cut = zonedDateTimeToInstant(addDays(day, -WEEK), clockOf(minutes), input.timeZone);
  const partial = input.sessions
    .filter((s) => productiveDay(s.started_at, input) === last && Date.parse(s.started_at) < +cut)
    .map((s) => cutAt(s, +cut));
  return sum([
    ...full.map((d) => toMinutes(input.totals.get(d)?.seconds ?? 0)),
    toMinutes(dailyTotals(partial, input.types, input).get(last)?.seconds ?? 0),
  ]);
}

/** Bagian sesi sebelum `cut`; jedanya diratakan karena waktunya tidak disimpan per menit. */
function cutAt(session: AggregateSession, cut: number): AggregateSession {
  if (session.ended_at === null) return session;
  const start = Date.parse(session.started_at);
  const end = Date.parse(session.ended_at);
  if (end <= cut) return session;
  const share = (cut - start) / (end - start);
  const active = session.active_seconds ?? (end - start) / 1000;
  return { ...session, active_seconds: active * share };
}

export interface HeatmapCell extends FocusDay {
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
  const first = addDays(weekStart(today), -WEEK * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: WEEK }, (_, d) => {
      const day = addDays(first, w * WEEK + d);
      if (day > today) return null;
      const focus = focusDay(day, totals.get(day), targetMinutes);
      return { ...focus, level: levelOf(focus.counted, targetMinutes) };
    }),
  );
}

export interface FocusHours {
  /** Rata-rata detik sehari di tiap jam lokal, 0–23. */
  seconds: number[];
  /** Jam yang terbanyak; `null` = belum ada catatan. */
  peak: number | null;
}

/** Jam fokus empat minggu terakhir, dirata-rata per hari sejak catatan pertama di rentang itu. */
export function focusHours(
  sessions: readonly AggregateSession[],
  types: readonly AggregateType[],
  options: DayOptions,
  today: LocalDay,
): FocusHours {
  const from = addDays(today, 1 - PATTERN_DAYS);
  const recent = sessions.filter((s) => {
    const day = productiveDay(s.started_at, options);
    return s.ended_at !== null && s.deleted_at === null && day >= from && day <= today;
  });
  const started = recent.map((s) => productiveDay(s.started_at, options)).sort()[0] ?? today;
  const days = daysBetween(started, today) + 1;
  const seconds = hourlyDistribution(recent, types, options).map((total) => total / days);
  const most = Math.max(...seconds);
  return { seconds, peak: most > 0 ? seconds.indexOf(most) : null };
}

/** Rata-rata nilai fokus (1–5) dari sesi yang dinilai, satu angka di belakang koma. */
export function focusRating(
  sessions: readonly Pick<AggregateSession, 'focus_rating'>[],
): { average: number; count: number } | null {
  const ratings = sessions.flatMap((s) => (s.focus_rating === null ? [] : [s.focus_rating]));
  if (ratings.length === 0) return null;
  return { average: Math.round((sum(ratings) / ratings.length) * 10) / 10, count: ratings.length };
}
