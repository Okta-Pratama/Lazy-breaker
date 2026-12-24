/**
 * Bahan skor harian dari jadwal (05 §5) dan deret mingguan untuk statistik (05 §6).
 * Hanya kejadian yang sudah lewat (atau sudah di-check-in) yang dihitung, supaya skor siang
 * hari tidak turun karena event/sholat yang memang belum waktunya.
 */
import type { Occurrence } from '../schedule';
import { addDays, type LocalDay } from '../time';
import type { DayTotal } from './aggregate';
import { weekStart } from './aggregate';

export type CheckinStatus = 'done' | 'late' | 'missed' | 'skipped';

export interface ScheduleScoreInput {
  /** Kejadian milik satu hari (event + sholat). */
  occurrences: readonly Occurrence[];
  /** Kunci kejadian (`Occurrence.key`) → status check-in. */
  checkins: ReadonlyMap<string, { status: CheckinStatus }>;
  now: Date;
  /** `productivity.prayerCheckins`: bila mati, sholat tidak masuk skor. */
  prayerCheckins: boolean;
}

export interface Tally {
  done: number;
  late: number;
  total: number;
}

export interface ScheduleScoreParts {
  mandatoryEvents: Tally | null;
  prayers: Tally | null;
}

function tally(
  items: readonly Occurrence[],
  checkins: ScheduleScoreInput['checkins'],
  isOver: (o: Occurrence) => boolean,
): Tally | null {
  const counted = items.filter((o) => checkins.has(o.key) || isOver(o));
  if (counted.length === 0) return null;
  const status = (o: Occurrence) => checkins.get(o.key)?.status;
  return {
    done: counted.filter((o) => status(o) === 'done').length,
    late: counted.filter((o) => status(o) === 'late').length,
    total: counted.length,
  };
}

export function scheduleScoreParts(input: ScheduleScoreInput): ScheduleScoreParts {
  const { occurrences, checkins, now } = input;
  const nowMs = now.getTime();
  const mandatory = occurrences.filter(
    // Rapat tim tidak di-check-in, jadi tidak boleh terhitung "terlewat".
    (o) => !o.meeting && o.priority === 3 && o.kind !== 'sleep' && o.kind !== 'prayer',
  );
  const prayers = input.prayerCheckins ? occurrences.filter((o) => o.kind === 'prayer') : [];
  return {
    mandatoryEvents: tally(mandatory, checkins, (o) => o.end.getTime() <= nowMs),
    // Sholat dianggap lewat setelah jendela sahnya habis, bukan setelah durasi singkatnya.
    prayers: tally(prayers, checkins, (o) => (o.window ?? o).end.getTime() <= nowMs),
  };
}

export interface WeekDay {
  day: LocalDay;
  /** Menit aktif per jenis (semua jenis), dibulatkan. */
  byType: Record<string, number>;
  /** Menit produktif (tanpa bobot). */
  minutes: number;
  /** Target harian (menit berbobot) tercapai. */
  met: boolean;
}

export function weekSeries(
  totals: ReadonlyMap<LocalDay, DayTotal>,
  today: LocalDay,
  targetMinutes: number,
): { days: WeekDay[]; metDays: number } {
  const monday = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i): WeekDay => {
    const day = addDays(monday, i);
    const total = totals.get(day);
    const byType: Record<string, number> = {};
    for (const [typeId, seconds] of Object.entries(total?.byType ?? {})) {
      byType[typeId] = Math.round(seconds / 60);
    }
    return {
      day,
      byType,
      minutes: Math.round((total?.seconds ?? 0) / 60),
      met: targetMinutes > 0 && (total?.weightedSeconds ?? 0) >= targetMinutes * 60,
    };
  });
  return { days, metDays: days.filter((d) => d.met).length };
}
