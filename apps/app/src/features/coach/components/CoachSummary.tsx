import { Card } from '@lazy-breaker/ui';
import { ChevronRight, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useCoachReports, useCoachSettings } from '../lib/data';
import { reportSummary } from '../lib/format';

/**
 * Saran mingguan di halaman Perkembangan (About #168): satu baris yang membuka laporan lengkap.
 * Sebelum dinyalakan isinya hanya ajakan, karena Coach tidak membaca apa pun tanpa izin (04 §7).
 */
export function CoachSummary() {
  const { t } = useTranslation();
  const settings = useCoachSettings();
  const reports = useCoachReports();
  if (!settings || !reports) return null;

  const report = reports[0];
  const open = report?.suggestions.filter((s) => s.state === null).length ?? 0;
  const enabled = settings.coach.enabled;
  const [title, detail] = report
    ? [
        report.status === 'dismissed' || open === 0
          ? t('coach.summary.report')
          : t('coach.summary.open', { count: open }),
        reportSummary(report, t),
      ]
    : enabled
      ? [
          t('coach.summary.waiting'),
          t('coach.summary.waitingDetail', {
            day: t(`coach.days.${String(settings.coach.weeklyDay)}`),
            time: settings.coach.weeklyTime,
          }),
        ]
      : [t('coach.summary.off'), t('coach.summary.offDetail')];

  return (
    <Card>
      <Link
        to="/coach"
        className="flex min-h-11 items-center gap-4 rounded-lg p-5 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Sparkles aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="line-clamp-2 text-sm text-muted-foreground">{detail}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
    </Card>
  );
}
