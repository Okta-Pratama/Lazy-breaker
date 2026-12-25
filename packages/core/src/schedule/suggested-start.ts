import { addDays, localTimeOf, type LocalDay } from '../time';

const STEP = 30;
/** Mulai jam ini orang merencanakan besok, bukan malam ini. */
const LATE = 23 * 60;
const MORNING = '08:00';

/**
 * Isian awal jadwal baru: setengah jam berikutnya, atau pagi bila yang sedang dilihat hari lain.
 * `day` = hari yang sedang dilihat di kalender.
 */
export function suggestedStart(
  now: Date,
  timeZone: string,
  day?: LocalDay,
): { day: LocalDay; time: string } {
  const local = localTimeOf(now, timeZone);
  if (day !== undefined && day !== local.day) return { day, time: MORNING };
  const minutes = (Math.floor(local.minutes / STEP) + 1) * STEP;
  if (minutes >= LATE) return { day: addDays(local.day, 1), time: MORNING };
  const pad = (n: number) => String(n).padStart(2, '0');
  return { day: local.day, time: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}` };
}
