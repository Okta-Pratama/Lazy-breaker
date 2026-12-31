import { Section } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { visibleSuggestions, type CurrentSettings } from '../lib/changes';
import type { CoachReportView, StoredSuggestion } from '../lib/data';
import { formatPeriod, insightText, isWrittenByAi, reportSummary } from '../lib/format';
import { ReportNumbers } from './ReportNumbers';
import { SuggestionList } from './SuggestionList';

/** Satu laporan: rangkumannya, sarannya, lalu yang terlihat dari angkanya. */
export function ReportView({
  report,
  latest,
  settings,
  onAnswer,
  children,
}: {
  report: CoachReportView;
  /** Hanya laporan terbaru yang sarannya bisa diterapkan. */
  latest: boolean;
  settings: CurrentSettings;
  onAnswer: (suggestion: StoredSuggestion, state: 'applied' | 'dismissed') => void;
  /** Isi kolom kanan di bawah angkanya. */
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const suggestions = visibleSuggestions(report, settings);
  const open = suggestions.filter((s) => s.state === null).length;
  const period = formatPeriod(report.periodStart, report.periodEnd, i18n.language);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
      <div className="flex min-w-0 flex-col gap-10">
        <section aria-labelledby="coach-report">
          <p className="text-sm text-muted-foreground">
            {t(isWrittenByAi(report) ? 'coach.report.byAi' : 'coach.report.byApp', { period })}
          </p>
          <h2
            id="coach-report"
            className="mt-0.5 text-[1.375rem] leading-snug font-semibold tracking-tight text-balance"
          >
            {latest
              ? open > 0
                ? t('coach.summary.open', { count: open })
                : t(suggestions.length > 0 ? 'coach.report.answered' : 'coach.report.none')
              : t('coach.report.focused', {
                  time: formatMinutes(report.metrics?.productivity.totalMinutes ?? 0, t),
                })}
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            {reportSummary(report, t)}
          </p>
        </section>
        <SuggestionList
          report={report}
          suggestions={suggestions}
          settings={settings}
          {...(latest ? { onAnswer } : {})}
        />
        {(['wins', 'patterns'] as const).map((section) =>
          report[section].length > 0 ? (
            <Section key={section} id={`coach-${section}`} title={t(`coach.report.${section}`)}>
              <ul className="divide-y border-t text-sm">
                {report[section].map((insight, i) => (
                  <li key={i} className="py-3">
                    <p className="max-w-[70ch]">
                      {insightText(section, insight, t, i18n.language)}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null,
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-10">
        {report.metrics ? <ReportNumbers metrics={report.metrics} /> : null}
        {children}
      </div>
    </div>
  );
}
