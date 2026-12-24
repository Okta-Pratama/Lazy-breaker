import type { useTranslation } from 'react-i18next';
import type { CoachReportView } from './data';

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

/** Kalimat rangkuman: tulisan AI, atau disusun dari angkanya bila AI tidak tersedia. */
export function reportSummary(
  report: Pick<CoachReportView, 'summary' | 'metrics'>,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (report.summary.trim() !== '') return report.summary;
  const metrics = report.metrics;
  return metrics && metrics.productivity.totalMinutes > 0
    ? t('coach.template.summary', {
        minutes: metrics.productivity.totalMinutes,
        met: metrics.productivity.daysTargetMet,
        days: metrics.daysCovered,
      })
    : t('coach.template.summaryEmpty');
}
