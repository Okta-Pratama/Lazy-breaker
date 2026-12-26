import type { RowOf } from '../schemas';
import type { Occurrence } from '../schedule';
import {
  addDays,
  dayOfWeek,
  localTimeOf,
  parseClock,
  toLocalDay,
  zonedDateTimeToInstant,
  type LocalDay,
} from '../time';

export type WakeAlarmRow = RowOf<'wake_alarms'>;

export interface AlarmTimesContext {
  now: Date;
  /** Panjang jadwal yang dikirim ke native (08 §3: 7 hari). */
  horizonDays: number;
  /** Zona waktu pengguna (`profiles.timezone`); alarm `fixed` memakai jam dinding zona ini. */
  timeZone: string;
  /**
   * Kejadian jadwal + sholat yang sudah diekspansi untuk rentang `now … now + horizonDays`.
   * Sholat harus dihitung meskipun fitur sholat dimatikan agar alarm Subuh tetap berfungsi.
   */
  occurrences: readonly Occurrence[];
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Hari ISO (1 = Senin … 7 = Minggu), sama dengan `wake_alarms.repeat_days`. */
function isoWeekday(day: LocalDay): number {
  return dayOfWeek(day) || 7;
}

function isLive(alarm: WakeAlarmRow): boolean {
  return alarm.is_enabled && alarm.deleted_at === null;
}

function fixedTimes(alarm: WakeAlarmRow, ctx: AlarmTimesContext): Date[] {
  const clock = alarm.alarm_time;
  if (clock === null) return [];
  if (alarm.once_date !== null) {
    return [zonedDateTimeToInstant(alarm.once_date, clock, ctx.timeZone)];
  }
  const days = new Set(alarm.repeat_days);
  if (days.size === 0) return [];
  const first = toLocalDay(ctx.now, ctx.timeZone);
  const result: Date[] = [];
  // Satu hari ekstra di ujung: horizon dihitung dalam jam, bukan hari kalender.
  for (let i = 0; i <= ctx.horizonDays; i += 1) {
    const day = addDays(first, i);
    if (days.has(isoWeekday(day))) result.push(zonedDateTimeToInstant(day, clock, ctx.timeZone));
  }
  return result;
}

function linkedTimes(alarm: WakeAlarmRow, ctx: AlarmTimesContext): Date[] {
  const offset = alarm.offset_minutes * MINUTE;
  if (alarm.time_mode === 'linked_event') {
    const id = alarm.linked_event_id;
    if (id === null) return [];
    return ctx.occurrences
      .filter((o) => o.eventId === id && !o.allDay)
      .map((o) => new Date((alarm.linked_anchor === 'end' ? o.end : o.start).getTime() + offset));
  }
  const prayer = alarm.linked_prayer;
  if (prayer === null) return [];
  return ctx.occurrences
    .filter((o) => o.kind === 'prayer' && o.prayer === prayer)
    .map((o) => new Date(o.start.getTime() + offset));
}

/**
 * Waktu bunyi nyata satu alarm (08 §3) di rentang `(now, now + horizonDays]`, urut dan tanpa
 * duplikat. Alarm nonaktif/terhapus atau yang tautannya hilang menghasilkan daftar kosong.
 */
export function resolveAlarmTimes(alarm: WakeAlarmRow, ctx: AlarmTimesContext): Date[] {
  if (!isLive(alarm)) return [];
  const raw = alarm.time_mode === 'fixed' ? fixedTimes(alarm, ctx) : linkedTimes(alarm, ctx);
  const from = ctx.now.getTime();
  const to = from + ctx.horizonDays * DAY;
  const unique = new Set(raw.map((d) => d.getTime()).filter((t) => t > from && t <= to));
  return [...unique].sort((a, b) => a - b).map((t) => new Date(t));
}

/** Alarm sekali yang jamnya sudah lewat: tidak akan berbunyi lagi walau masih tercatat menyala. */
export function isAlarmPast(alarm: WakeAlarmRow, now: Date, timeZone: string): boolean {
  if (alarm.time_mode !== 'fixed' || alarm.once_date === null || alarm.alarm_time === null) {
    return false;
  }
  const at = zonedDateTimeToInstant(alarm.once_date, alarm.alarm_time, timeZone);
  return at.getTime() <= now.getTime();
}

/**
 * Tanggal untuk alarm sekali: hari ini bila jamnya belum lewat, selain itu besok
 * (perilaku jam alarm biasa).
 */
export function nextOnceDate(clock: string, now: Date, timeZone: string): LocalDay {
  const local = localTimeOf(now, timeZone);
  return parseClock(clock) > local.minutes ? local.day : addDays(local.day, 1);
}

/**
 * Kolom yang berubah saat sakelar alarm digeser. Alarm sekali yang sudah lewat pindah ke jam itu
 * berikutnya; tanpa ini ia menyala dengan tanggal lama dan tidak pernah berbunyi.
 */
export function switchAlarm(
  alarm: WakeAlarmRow,
  on: boolean,
  now: Date,
  timeZone: string,
): Partial<Pick<WakeAlarmRow, 'is_enabled' | 'once_date'>> {
  if (!on || alarm.alarm_time === null || !isAlarmPast(alarm, now, timeZone)) {
    return { is_enabled: on };
  }
  return { is_enabled: true, once_date: nextOnceDate(alarm.alarm_time, now, timeZone) };
}

/**
 * Jam lokal (`HH:MM`) waktu bunyi terakhir. Native memakainya untuk alarm tertaut setelah
 * jadwal 7 hari habis tanpa aplikasi dibuka (08 §3: "memakai jam terakhir yang diketahui").
 */
export function fallbackClock(times: readonly Date[], timeZone: string): string | null {
  const last = times.at(-1);
  if (!last) return null;
  const { minutes } = localTimeOf(last, timeZone);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
