import { describeDue, localTimeOf, type DayOptions } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatDueParts } from './format';

/** Tenggat seperti orang menyebutnya: "Terlambat 3 hari", "Besok, 20.00", "Rabu, 20.00". */
export function dueLabel(
  dueAt: string,
  now: Date,
  options: DayOptions,
  locale: string,
  t: TFunction,
): string {
  const due = describeDue(dueAt, now, options);
  const { day, time, date, fullDate, weekdayName } = formatDueParts(
    dueAt,
    options.timeZone,
    locale,
  );
  // Tahunnya ditulis hanya bila bukan tahun ini.
  const sameYear = day.slice(0, 4) === localTimeOf(now, options.timeZone).day.slice(0, 4);
  const calendar = sameYear ? date : fullDate;
  const withTime = (text: string) => (due.timed ? `${text}, ${time}` : text);
  switch (due.kind) {
    case 'lateToday':
      return t('focus.due.lateSince', { since: time });
    case 'lateYesterday':
      return t('focus.due.lateYesterday');
    case 'lateDays':
      return t('focus.due.lateDays', { count: due.days });
    case 'lateLong':
      return t('focus.due.lateSince', { since: calendar });
    case 'today':
    case 'tomorrow':
      return withTime(t(`focus.due.${due.kind}`));
    case 'weekday':
      return withTime(weekdayName);
    case 'date':
      return calendar;
  }
}
