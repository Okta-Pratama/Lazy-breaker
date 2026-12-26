import type { CoachInsight } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatWallClock } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import type { CoachReportView, StoredSuggestion } from './data';

/** Rentang tanggal laporan, mis. "7–13 Des 2026" (tanggal lokal, tanpa geser zona waktu). */
export function formatPeriod(start: string, end: string, locale: string): string {
  const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
  const format = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return format.formatRange(toDate(start), toDate(end));
}

export const isWrittenByAi = (report: Pick<CoachReportView, 'summary'>): boolean =>
  report.summary.trim() !== '';

/** Kalimat rangkuman: tulisan AI, atau disusun dari angkanya bila AI tidak tersedia. */
export function reportSummary(
  report: Pick<CoachReportView, 'summary' | 'metrics'>,
  t: TFunction,
): string {
  if (isWrittenByAi(report)) return report.summary;
  const metrics = report.metrics;
  return metrics && metrics.productivity.totalMinutes > 0
    ? t('coach.template.summary', {
        time: formatMinutes(metrics.productivity.totalMinutes, t),
        met: metrics.productivity.daysTargetMet,
        days: metrics.daysCovered,
      })
    : t('coach.template.summaryEmpty');
}

/** Angka mentah di laporan otomatis ditulis dengan cara yang sama seperti di halaman lain. */
function readable(params: CoachInsight['params'], t: TFunction, locale: string) {
  const { minutes, hour } = params;
  return {
    ...params,
    ...(typeof minutes === 'number' ? { time: formatMinutes(minutes, t) } : {}),
    ...(typeof hour === 'number'
      ? { clock: formatWallClock(`${String(hour).padStart(2, '0')}:00`, locale) }
      : {}),
  };
}

export function insightText(
  section: 'wins' | 'patterns',
  { key, params, text }: CoachInsight,
  t: TFunction,
  locale: string,
): string {
  return key ? t(`coach.template.${section}.${key}`, readable(params, t, locale)) : text;
}

export function suggestionText(
  { key, params, title, detail }: StoredSuggestion,
  t: TFunction,
  locale: string,
): { title: string; detail: string } {
  if (!key) return { title, detail };
  const values = readable(params, t, locale);
  return {
    title: t(`coach.template.suggestions.${key}.title`, values),
    detail: t(`coach.template.suggestions.${key}.detail`, values),
  };
}
