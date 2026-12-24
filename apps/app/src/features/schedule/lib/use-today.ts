import {
  findPrayerGaps,
  sleepWarnings,
  type LocalDay,
  type Occurrence,
  type RowOf,
} from '@lazy-breaker/core';
import { useMemo } from 'react';
import {
  canCheckIn,
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
  type ScheduleContext,
} from './hooks';
import { currentLocalDay, dayRange } from './time';

const ASK_AFTER_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface TodaySchedule {
  now: Date;
  day: LocalDay;
  ctx: ScheduleContext;
  hasEvents: boolean;
  hasSleepEvent: boolean;
  checkins: ReadonlyMap<string, RowOf<'checkins'>>;
  /** Semua kejadian hari ini, untuk garis hari. */
  todays: Occurrence[];
  /** Kegiatan yang sedang dijalani; yang lain yang bersamaan ada di `upcoming`. */
  main: Occurrence | null;
  /** Kegiatan berikutnya, bisa jadi baru besok. */
  next: Occurrence | null;
  /** Yang masih berjalan dan yang akan datang, termasuk yang pertama besok bila perlu. */
  upcoming: Occurrence[];
  past: Occurrence[];
  /** Mulai dari sini sudah hari berikutnya. */
  dayEnd: Date;
  /** Sholat berikutnya dan celahnya di antara kegiatan. */
  prayer: { key: string; gap: { start: Date; end: Date } | null; inSleep: boolean } | null;
  /** Jadwal Wajib yang sudah lama selesai tetapi belum ditandai (03 §3.5). */
  ask: Occurrence[];
  /** Menit kurang dari batas tidur sehat, bila tidur hari ini terlalu pendek. */
  sleepShortBy: number | null;
}

/** Yang ditonjolkan: bukan tidur, lalu yang paling penting, lalu yang terakhir dimulai. */
function pickMain(current: readonly Occurrence[]): Occurrence | null {
  const rank = (o: Occurrence) => (o.kind === 'sleep' ? 0 : o.priority);
  return (
    [...current].sort((a, b) => rank(b) - rank(a) || b.start.getTime() - a.start.getTime())[0] ??
    null
  );
}

/** Isi Hari Ini dari modul Jadwal (03 §3.1). `null` = masih memuat. */
export function useTodaySchedule(): TodaySchedule | null {
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow();
  return useMemo(() => {
    if (!rows || !ctx) return null;
    const day = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = dayRange(day, ctx.timeZone, ctx.dayStart);
    // Melihat sampai besok supaya "berikutnya" & sholat berikutnya tetap ada di malam hari,
    // dan sejak kemarin untuk pertanyaan "tadi hadir?".
    const all = computeAll(rows, ctx, {
      start: new Date(range.start.getTime() - DAY_MS),
      end: new Date(range.end.getTime() + DAY_MS),
    });
    const checkins = checkinIndex(rows.checkins);
    const todays = all.filter((o) => o.end > range.start && o.start < range.end);
    const busy = all.filter((o) => o.kind !== 'prayer');
    const main = pickMain(busy.filter((o) => o.start <= now && o.end > now && !o.allDay));
    const next = busy.find((o) => o.start > now && !o.allDay);
    const nextPrayer = all.find((o) => o.kind === 'prayer' && o.start > now);
    const past = todays.filter((o) => o.end <= now && !o.allDay);
    const left = todays.filter((o) => o !== main && !past.includes(o));
    const tomorrow = [next, nextPrayer].flatMap((o) => (o && !left.includes(o) ? [o] : []));
    return {
      now,
      day,
      ctx,
      hasEvents: rows.events.some((e) => e.is_active) || rows.meetings.length > 0,
      hasSleepEvent: rows.events.some((e) => e.kind === 'sleep' && e.is_active),
      checkins,
      todays,
      main,
      next: next ?? null,
      upcoming: [...left, ...tomorrow].sort((a, b) => a.start.getTime() - b.start.getTime()),
      past,
      dayEnd: range.end,
      prayer: nextPrayer
        ? {
            key: nextPrayer.key,
            gap: findPrayerGaps(nextPrayer, busy)[0] ?? null,
            // Tanpa celah hanya karena jam tidur (umumnya Subuh) bukan bentrok kegiatan.
            inSleep:
              findPrayerGaps(
                nextPrayer,
                busy.filter((o) => o.kind !== 'sleep'),
              ).length > 0,
          }
        : null,
      ask: busy.filter((o) => {
        const since = now.getTime() - o.end.getTime();
        return (
          o.priority === 3 &&
          o.kind !== 'sleep' &&
          canCheckIn(o, ctx) &&
          !checkins.has(o.key) &&
          since >= ASK_AFTER_MS &&
          since <= DAY_MS
        );
      }),
      sleepShortBy:
        sleepWarnings(
          todays.filter((o) => o.kind === 'sleep'),
          ctx.settings.sleep.minHealthyMinutes,
        )[0]?.shortByMinutes ?? null,
    };
  }, [rows, ctx, now]);
}
