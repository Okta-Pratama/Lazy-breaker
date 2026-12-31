import { Lightbulb } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatWallClock } from '@/features/schedule';
import { LinkRow } from '@/shared/LinkRows';
import type { BackState } from '@/shared/use-back-to';
import { visibleSuggestions } from '../lib/changes';
import { useCoachReports, useCoachSettings } from '../lib/data';
import { formatPeriod } from '../lib/format';

/**
 * Saran mingguan di halaman Perkembangan (About #168, #268): satu baris yang membuka laporannya.
 * Sebelum dinyalakan isinya hanya ajakan, karena tidak ada yang dibaca tanpa izin (04 §7).
 */
export function CoachRow({ back }: { back: BackState }) {
  const { t, i18n } = useTranslation();
  const settings = useCoachSettings();
  const reports = useCoachReports();
  if (!settings || !reports) return null;

  const report = reports[0];
  const open = report
    ? visibleSuggestions(report, settings).filter((s) => s.state === null).length
    : 0;
  const note = report
    ? open > 0
      ? t('coach.summary.open', { count: open })
      : t('coach.summary.report', {
          period: formatPeriod(report.periodStart, report.periodEnd, i18n.language),
        })
    : settings.coach.enabled
      ? t('coach.summary.waitingDetail', {
          day: t(`coach.days.${String(settings.coach.weeklyDay)}`),
          time: formatWallClock(settings.coach.weeklyTime, i18n.language),
        })
      : t('coach.summary.off');

  return <LinkRow to="/coach" back={back} icon={Lightbulb} title={t('coach.title')} note={note} />;
}
