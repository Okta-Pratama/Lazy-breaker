/**
 * Periode laporan AI Coach (04 §7): satu minggu Senin–Minggu menurut hari produktif pengguna.
 * Laporan boleh dibuat kapan saja dalam minggu itu (tombol), cron membuatnya sekali saat hari &
 * jam pilihan pengguna tiba. Unik per `(user_id, period_start)` sehingga maksimal 1 per minggu.
 */
import { productiveDay, weekStart, type DayOptions } from '../productivity/aggregate';
import type { CoachSettings } from '../schemas';
import { addDays, dayOfWeek, localTimeOf, parseClock, type LocalDay } from '../time';

export interface CoachPeriod {
  start: LocalDay;
  end: LocalDay;
  /** Hari produktif saat laporan dibuat; metrik hanya menghitung `start`..`today`. */
  today: LocalDay;
  days: LocalDay[];
}

export function coachPeriod(now: Date, options: DayOptions): CoachPeriod {
  const today = productiveDay(now, options);
  const start = weekStart(today);
  const days: LocalDay[] = [];
  for (let day = start; day <= today; day = addDays(day, 1)) days.push(day);
  return { start, end: addDays(start, 6), today, days };
}

/** 1 = Senin … 7 = Minggu. */
function isoWeekday(day: LocalDay): number {
  const dow = dayOfWeek(day);
  return dow === 0 ? 7 : dow;
}

/**
 * Cron per jam memakai ini untuk memilih pengguna: Coach aktif, minggu ini belum ada laporan,
 * dan hari/jam pilihan (`weeklyDay`, `weeklyTime`) di zona waktu pengguna sudah lewat.
 */
export function isCoachDue(
  settings: CoachSettings,
  now: Date,
  options: DayOptions,
  hasReportThisWeek: boolean,
): boolean {
  if (!settings.enabled || hasReportThisWeek) return false;
  const { today } = coachPeriod(now, options);
  const weekday = isoWeekday(today);
  if (weekday !== settings.weeklyDay) return weekday > settings.weeklyDay;
  const local = localTimeOf(now, options.timeZone);
  // Lewat tengah malam tapi belum batas hari: masih hari produktif yang sama, jam pasti lewat.
  return local.day !== today || local.minutes >= parseClock(settings.weeklyTime);
}
