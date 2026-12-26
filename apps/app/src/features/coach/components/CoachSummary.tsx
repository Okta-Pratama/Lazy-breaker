import { ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatWallClock } from '@/features/schedule';
import { visibleSuggestions } from '../lib/changes';
import { useCoachReports, useCoachSettings } from '../lib/data';
import { formatPeriod, reportSummary } from '../lib/format';

/**
 * Saran mingguan di halaman Perkembangan (About #168): satu baris yang membuka laporannya. Sebelum
 * dinyalakan isinya hanya ajakan, karena tidak ada yang dibaca tanpa izin (04 §7).
 */
export function CoachSummary() {
  const { t, i18n } = useTranslation();
  const settings = useCoachSettings();
  const reports = useCoachReports();
  if (!settings || !reports) return null;

  const report = reports[0];
  const open = report
    ? visibleSuggestions(report, settings).filter((s) => s.state === null).length
    : 0;
  const [title, note] = report
    ? [
        open > 0
          ? t('coach.summary.open', { count: open })
          : t('coach.summary.report', {
              period: formatPeriod(report.periodStart, report.periodEnd, i18n.language),
            }),
        reportSummary(report, t),
      ]
    : settings.coach.enabled
      ? [
          t('coach.summary.waiting'),
          t('coach.summary.waitingDetail', {
            day: t(`coach.days.${String(settings.coach.weeklyDay)}`),
            time: formatWallClock(settings.coach.weeklyTime, i18n.language),
          }),
        ]
      : [t('coach.summary.off'), t('coach.summary.offDetail')];

  return (
    <Section id="weekly-suggestions" title={t('coach.title')}>
      <ul className="border-y">
        <ListRow
          title={
            <Link to="/coach" className={ROW_LINK_CLASS}>
              {title}
            </Link>
          }
          note={<span className="line-clamp-3">{note}</span>}
          control={
            <ChevronRight
              aria-hidden="true"
              className="size-4 text-muted-foreground"
              strokeWidth={1.75}
            />
          }
        />
      </ul>
    </Section>
  );
}
