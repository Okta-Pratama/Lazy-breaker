/**
 * Minggu yang dilaporkan di Saran mingguan (04 §7), Senin–Minggu menurut hari produktif pengguna.
 *
 * Senin sampai Rabu laporannya tentang minggu sebelumnya: minggu yang baru jalan sehari belum bisa
 * bercerita apa-apa, padahal satu minggu hanya punya satu laporan (unik `(user_id, period_start)`).
 * Cron membuatnya saat hari & jam pilihan pengguna tiba; tombolnya boleh kapan saja.
 */
import { productiveDay, weekStart, type DayOptions } from '../productivity/aggregate';
import type { CoachSettings } from '../schemas';
import { addDays, dayOfWeek, localTimeOf, parseClock, type LocalDay } from '../time';

export interface CoachPeriod {
  start: LocalDay;
  end: LocalDay;
  /** Hari produktif saat laporan dibuat. Bisa sudah lewat dari `end`. */
  today: LocalDay;
  /** Hari yang dihitung: tujuh, atau `start` sampai hari ini bila minggunya belum selesai. */
  days: LocalDay[];
  /** Hari terakhir di `days`. */
  lastDay: LocalDay;
}

/** 1 = Senin … 7 = Minggu. */
function isoWeekday(day: LocalDay): number {
  const dow = dayOfWeek(day);
  return dow === 0 ? 7 : dow;
}

/** Hari 1–3 (Senin–Rabu) melaporkan minggu sebelumnya. */
export const reportsLastWeek = (weekday: number): boolean => weekday <= 3;

function reportedWeek(day: LocalDay): LocalDay {
  const monday = weekStart(day);
  return reportsLastWeek(isoWeekday(day)) ? addDays(monday, -7) : monday;
}

export function coachPeriod(now: Date, options: DayOptions): CoachPeriod {
  const today = productiveDay(now, options);
  const start = reportedWeek(today);
  const end = addDays(start, 6);
  const lastDay = today < end ? today : end;
  const days: LocalDay[] = [];
  for (let day = start; day <= lastDay; day = addDays(day, 1)) days.push(day);
  return { start, end, today, days, lastDay };
}

/** Jam pilihannya di hari produktif `today` sudah lewat. */
function timePassed(settings: CoachSettings, now: Date, today: LocalDay, timeZone: string) {
  const local = localTimeOf(now, timeZone);
  // Lewat tengah malam tapi belum batas hari: masih hari produktif yang sama, jam pasti lewat.
  return local.day !== today || local.minutes >= parseClock(settings.weeklyTime);
}

/**
 * Cron per jam memakai ini untuk memilih pengguna: menyala, minggu yang dilaporkan belum punya
 * laporan, dan hari/jam pilihan (`weeklyDay`, `weeklyTime`) di zona waktu pengguna sudah lewat.
 */
export function isCoachDue(
  settings: CoachSettings,
  now: Date,
  options: DayOptions,
  hasReport: boolean,
): boolean {
  if (!settings.enabled || hasReport) return false;
  const { today } = coachPeriod(now, options);
  const weekday = isoWeekday(today);
  // Hari ini dan hari pilihannya harus melaporkan minggu yang sama.
  if (reportsLastWeek(weekday) !== reportsLastWeek(settings.weeklyDay)) return false;
  if (weekday !== settings.weeklyDay) return weekday > settings.weeklyDay;
  return timePassed(settings, now, today, options.timeZone);
}

/** Hari laporan otomatis berikutnya, melompati minggu yang laporannya sudah ada. */
export function nextCoachReport(
  settings: CoachSettings,
  now: Date,
  options: DayOptions,
  /** `period_start` laporan yang sudah ada. */
  reported: readonly LocalDay[],
): LocalDay {
  const today = productiveDay(now, options);
  let day = addDays(today, (settings.weeklyDay - isoWeekday(today) + 7) % 7);
  if (day === today && timePassed(settings, now, today, options.timeZone)) day = addDays(day, 7);
  while (reported.includes(reportedWeek(day))) day = addDays(day, 7);
  return day;
}
