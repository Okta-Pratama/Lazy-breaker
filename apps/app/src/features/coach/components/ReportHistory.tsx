import { Badge, cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import type { CoachReportView } from '../lib/data';
import { formatPeriod } from '../lib/format';

export function ReportHistory({
  reports,
  selectedId,
  onSelect,
}: {
  reports: CoachReportView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <section aria-labelledby="coach-history">
      <h2 id="coach-history" className="mb-2 text-base font-semibold">
        {t('coach.history.title')}
      </h2>
      <ul className="flex flex-col gap-2">
        {reports.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              aria-current={r.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(r.id)}
              className={cn(
                'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border bg-card p-4 text-left hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                r.id === selectedId && 'border-primary',
              )}
            >
              <span className="font-medium">
                {formatPeriod(r.periodStart, r.periodEnd, i18n.language)}
              </span>
              <Badge variant="outline">{t(`coach.history.status.${r.status}`)}</Badge>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
