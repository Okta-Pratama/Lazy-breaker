import { meetingAlarmTimes } from '../schedule';
import { localTimeOf, parseClock } from '../time';
import {
  isAlarmPast,
  resolveAlarmTimes,
  switchAlarm,
  type AlarmTimesContext,
  type WakeAlarmRow,
} from './alarm-times';

/** Satu baris di daftar alarm: alarm buatan sendiri, atau alarm rapat tim. */
export interface AlarmListItem {
  /** Id alarm, atau id rapatnya. */
  id: string;
  title: string;
  /** `null` untuk alarm rapat tim. */
  alarm: WakeAlarmRow | null;
  /** Alarm rapat: berapa menit sebelum rapatnya mulai. */
  lead: number | null;
  /** Akan berbunyi. Alarm sekali yang sudah lewat tidak dihitung menyala. */
  on: boolean;
  /** Bunyi berikutnya; untuk yang mati, kapan ia berbunyi bila dinyalakan. */
  at: Date | null;
}

/** Bunyi berikutnya seolah alarmnya dinyalakan sekarang, untuk daftar dan formulir. */
export function nextRing(alarm: WakeAlarmRow, ctx: AlarmTimesContext): Date | null {
  const live = { ...alarm, ...switchAlarm(alarm, true, ctx.now, ctx.timeZone) };
  return resolveAlarmTimes(live, ctx)[0] ?? null;
}

/**
 * Semua yang bisa berbunyi, urut menurut jam di hari itu seperti jam alarm biasa. Yang belum punya
 * jam (jadwalnya dihapus, kota belum diisi) paling bawah.
 */
export function listAlarms(
  alarms: readonly WakeAlarmRow[],
  /** Alarm rapat: id rapat → menit sebelum mulai. */
  meetings: Readonly<Record<string, number>>,
  ctx: AlarmTimesContext,
): AlarmListItem[] {
  const own = alarms.map((alarm): AlarmListItem => ({
    id: alarm.id,
    title: alarm.label,
    alarm,
    lead: null,
    on: alarm.is_enabled && !isAlarmPast(alarm, ctx.now, ctx.timeZone),
    at: nextRing(alarm, ctx),
  }));
  const times = meetingAlarmTimes(ctx.occurrences, meetings, ctx.now, ctx.horizonDays);
  const team = [...times].map(([id, { title, times: rings }]): AlarmListItem => ({
    id,
    title,
    alarm: null,
    lead: meetings[id] ?? null,
    on: true,
    at: rings[0] ?? null,
  }));
  const clock = ({ alarm, at }: AlarmListItem) => {
    if (at) return localTimeOf(at, ctx.timeZone).minutes;
    return alarm?.alarm_time ? parseClock(alarm.alarm_time) : Number.POSITIVE_INFINITY;
  };
  return [...own, ...team].sort((a, b) => {
    const [first, second] = [clock(a), clock(b)];
    return first === second ? a.title.localeCompare(b.title) : first - second;
  });
}

/** Alarm yang paling cepat berbunyi; `null` bila tidak ada yang akan berbunyi. */
export function nextAlarm(items: readonly AlarmListItem[]): AlarmListItem | null {
  let first: AlarmListItem | null = null;
  for (const item of items) {
    if (!item.on || !item.at) continue;
    if (!first?.at || item.at < first.at) first = item;
  }
  return first;
}
