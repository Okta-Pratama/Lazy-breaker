import { ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Fold } from '@/shared/Fold';
import { useBackState } from '@/shared/use-back-to';
import type { CoachReportView } from '../lib/data';
import { formatPeriod } from '../lib/format';

const SHORT_LIST = 4;

/** Laporan lain, terbaru dulu. Dibuka lewat alamatnya, jadi Kembali dan gulirannya wajar. */
export function ReportHistory({
  reports,
  shownId,
}: {
  reports: readonly CoachReportView[];
  shownId: string;
}) {
  const { t, i18n } = useTranslation();
  // Asalnya ikut dibawa, supaya Kembali tetap pulang ke tempat laporannya dibuka.
  const back = useBackState();
  const [showAll, setShowAll] = useState(false);
  if (reports.length < 2) return null;
  const hidden = showAll || reports.length <= SHORT_LIST + 1 ? 0 : reports.length - SHORT_LIST;
  return (
    <Section id="coach-history" title={t('coach.history.title')}>
      <ul className="divide-y border-t text-sm">
        {reports.slice(0, reports.length - hidden).map((report, i) => {
          const applied = report.suggestions.filter((s) => s.state === 'applied').length;
          const shown = report.id === shownId;
          return (
            <ListRow
              key={report.id}
              {...(shown ? { 'aria-current': 'true' as const } : {})}
              title={
                shown ? (
                  formatPeriod(report.periodStart, report.periodEnd, i18n.language)
                ) : (
                  <Link
                    to={i === 0 ? '/coach' : `/coach?report=${report.id}`}
                    state={back}
                    className={ROW_LINK_CLASS}
                  >
                    {formatPeriod(report.periodStart, report.periodEnd, i18n.language)}
                  </Link>
                )
              }
              note={
                shown
                  ? t('coach.history.shown')
                  : applied > 0
                    ? t('coach.history.applied', { count: applied })
                    : null
              }
            />
          );
        })}
      </ul>
      {hidden > 0 ? (
        <Fold open={false} onToggle={() => setShowAll(true)}>
          {t('coach.history.more', { count: hidden })}
        </Fold>
      ) : null}
    </Section>
  );
}
