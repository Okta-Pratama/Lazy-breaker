import type { TFunction } from 'i18next';
import { formatMinutes } from '@/shared/format-minutes';
import {
  eventName,
  linkKind,
  type AlarmRow,
  type LinkableEvent,
  type LinkKind,
  type Moment,
} from './alarm-draft';

/** "Senin sampai Jumat", "Senin, Rabu, dan Jumat", "Setiap hari", atau "Sekali saja". */
export function describeDays(days: readonly number[], locale: string, t: TFunction): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  const [first] = sorted;
  const last = sorted.at(-1);
  if (first === undefined || last === undefined) return t('wakeup.repeat.once');
  if (sorted.length === 7) return t('wakeup.repeat.everyday');
  const name = (day: number) => t(`wakeup.daysLong.${String(day)}`);
  // Dua hari yang berurutan lebih enak dibaca "Sabtu dan Minggu".
  if (sorted.length > 2 && last - first === sorted.length - 1) {
    return t('wakeup.repeat.range', { from: name(first), to: name(last) });
  }
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(sorted.map(name));
}

/** Kalimat di bawah pilihan harinya: "Setiap Senin sampai Jumat", "Setiap hari". */
export function describeEvery(days: readonly number[], locale: string, t: TFunction): string {
  const text = describeDays(days, locale, t);
  return days.length === 0 || days.length === 7 ? text : t('wakeup.repeat.every', { days: text });
}

/**
 * "10 mnt sebelum mulai", "Tepat saat bangun", "15 mnt sebelum Subuh". `name`: nama sholatnya, atau
 * nama jadwal bila perlu disebut ("10 mnt sebelum Kuliah").
 */
export function describeMoment(
  kind: LinkKind,
  { anchor, offset }: Moment,
  t: TFunction,
  name?: string,
): string {
  const what = () => {
    if (kind === 'prayer') return name ?? '';
    if (kind === 'sleep') return t(anchor === 'end' ? 'wakeup.moment.wake' : 'wakeup.moment.bed');
    if (!name) return t(anchor === 'end' ? 'wakeup.moment.end' : 'wakeup.moment.start');
    if (anchor === 'start' && offset !== 0) return name;
    return t(anchor === 'end' ? 'wakeup.moment.ends' : 'wakeup.moment.starts', { title: name });
  };
  if (offset === 0) {
    return t(kind === 'prayer' ? 'wakeup.moment.atPrayer' : 'wakeup.moment.exact', {
      what: what(),
    });
  }
  return t(offset < 0 ? 'wakeup.moment.before' : 'wakeup.moment.after', {
    time: formatMinutes(Math.abs(offset), t),
    what: what(),
  });
}

/** Keterangan satu alarm di daftar: harinya, atau apa yang diikutinya. */
export function describeAlarm(
  alarm: AlarmRow,
  event: LinkableEvent | undefined,
  locale: string,
  t: TFunction,
): string {
  if (alarm.time_mode === 'fixed') return describeDays(alarm.repeat_days, locale, t);
  const moment: Moment = { anchor: alarm.linked_anchor ?? 'start', offset: alarm.offset_minutes };
  if (alarm.time_mode === 'linked_prayer') {
    const prayer = t(`schedule.prayers.${alarm.linked_prayer ?? 'subuh'}`);
    return describeMoment('prayer', { ...moment, anchor: 'start' }, t, prayer);
  }
  if (!event) return t('wakeup.missingEvent');
  // Nama jadwalnya sudah terbaca sebagai nama alarm; tidak perlu diulang.
  const known = alarm.label === eventName(event);
  return describeMoment(linkKind(event), moment, t, known ? undefined : event.title);
}
