/**
 * Bahan skor harian (05 §5) dari jadwal, alarm, dan kunci aplikasi.
 * Hanya kejadian yang sudah lewat (atau sudah di-check-in) yang dihitung, supaya skor siang
 * hari tidak turun karena event/sholat yang memang belum waktunya.
 */
import type { Occurrence } from '../schedule';
import {
  grantedMinutesOn,
  productiveDayRange,
  usedMinutesOn,
  type LedgerRowLike,
  type UsageRowLike,
  type WakeLogLike,
} from '../guard/history';
import type { LocalDay } from '../time';
import { isWakeCounted, isWakeOnTime } from '../wakeup/logs';
import type { DayOptions } from './aggregate';
import type { ScoreInput } from './score';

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

export interface HabitScoreInput extends DayOptions {
  day: LocalDay;
  wakeLogs: readonly WakeLogLike[];
  ledger: readonly (LedgerRowLike & { reason: string })[];
  usage: readonly UsageRowLike[];
}

/**
 * Bahan skor dari Alarm & Kunci. Alarm dan kunci yang tidak dipakai hari itu tidak ikut dihitung.
 * Tidur belum bisa: pemakaian aplikasi disimpan per hari, bukan per jam tidurnya.
 */
export function habitScoreParts(
  input: HabitScoreInput,
): Pick<ScoreInput, 'wakeOnTime' | 'leisure'> {
  const { day } = input;
  const { start, end } = productiveDayRange(day, input.timeZone, input.dayStart);
  const woke = input.wakeLogs.filter((log) => {
    const at = Date.parse(log.scheduled_for);
    return at >= start.getTime() && at < end.getTime() && isWakeCounted(log);
  });
  const locked = input.ledger.some(
    (r) => r.ledger_date === day && r.deleted_at === null && r.reason === 'base',
  );
  return {
    wakeOnTime: woke.length > 0 ? woke.some(isWakeOnTime) : null,
    leisure: locked
      ? {
          usedMinutes: Math.floor(usedMinutesOn(input.usage, day)),
          grantedMinutes: grantedMinutesOn(input.ledger, day),
        }
      : null,
  };
}
