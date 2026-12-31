import { parseClock, type LocalDay, type PlanDraft, type PlanKind } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatDay, formatWallClock } from '@/features/schedule';
import { describeEvery } from '@/features/wakeup';

/** Lama jadwal bila jam selesainya tidak disebut; sama dengan bawaan formulirnya. */
const DEFAULT_MINUTES = 60;

export function addMinutes(clock: string, minutes: number): string {
  const total = (parseClock(clock) + minutes) % 1440;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Jam selesai bawaan diisi sejak awal, supaya yang tersimpan sudah terlihat di rancangannya. */
export function finishRow<T extends PlanDraft>(row: T): T {
  if (row.kind !== 'event' || row.time === null || row.end !== null) return row;
  return { ...row, end: addMinutes(row.time, DEFAULT_MINUTES) };
}

/** "Jumat, 8 Januari"; tanggalnya tidak boleh terbelah di ujung baris. */
export const planDay = (day: LocalDay, locale: string) =>
  formatDay(day, locale).replace(/(\d+) (\p{L}+)$/u, '$1\u00a0$2');

/** Di tengah kalimat: "setiap Selasa". */
export function everyText(weekly: readonly number[], locale: string, t: TFunction): string {
  const text = describeEvery(weekly, locale, t);
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function planClock({ time, end }: PlanDraft, locale: string, t: TFunction): string {
  if (time === null) return '';
  const start = formatWallClock(time, locale);
  if (end === null) return start;
  return t('assistant.plans.range', { start, end: formatWallClock(end, locale) });
}

/** Keterangan di bawah judulnya, dan di kalimat "Tersimpan". */
export function planWhen(row: PlanDraft, locale: string, t: TFunction): string {
  const { kind, day, weekly } = row;
  const date =
    weekly.length > 0 && kind !== 'task'
      ? everyText(weekly, locale, t)
      : day === null
        ? ''
        : planDay(day, locale);
  const clock = kind === 'alarm' ? '' : planClock(row, locale, t);
  const when = [date, clock].filter(Boolean).join(', ');
  if (kind !== 'task') return when;
  return day === null ? t('assistant.plans.noDue') : t('assistant.plans.due', { when });
}

const KINDS: readonly PlanKind[] = ['task', 'event', 'alarm'];

/** "2 tugas", "1 jadwal dan 1 alarm". */
export function countPlans(rows: readonly PlanDraft[], locale: string, t: TFunction): string {
  const parts = KINDS.flatMap((kind) => {
    const count = rows.filter((row) => row.kind === kind).length;
    return count > 0 ? [t(`assistant.plans.count.${kind}`, { count })] : [];
  });
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(parts);
}

/** Kalimat pembuka di atas rancangannya. */
export function introText(rows: readonly PlanDraft[], locale: string, t: TFunction): string {
  const kinds = KINDS.filter((kind) => rows.some((row) => row.kind === kind));
  const [only] = kinds;
  if (kinds.length === 1 && only) {
    const text = t(`assistant.plans.intro.${only}`, { count: rows.length });
    const dated = only === 'task' && rows.some((row) => row.day !== null);
    return dated ? `${text} ${t('assistant.plans.checkDate')}` : text;
  }
  const names = new Intl.ListFormat(locale, { type: 'conjunction' }).format(
    kinds.map((kind) => t(`assistant.plans.kindInline.${kind}`)),
  );
  return t('assistant.plans.introMixed', { names });
}
