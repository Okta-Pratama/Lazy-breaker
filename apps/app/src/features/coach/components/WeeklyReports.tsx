import type { DayOptions } from '@lazy-breaker/core';
import { EmptyState } from '@lazy-breaker/ui';
import { Sparkles } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { setSuggestionState } from '../lib/apply';
import type { CoachReportView, CoachSettingsBundle } from '../lib/data';
import { useAnswer } from '../lib/use-answer';
import { NextReport } from './NextReport';
import { ReportHistory } from './ReportHistory';
import { ReportView } from './ReportView';

/** Laporan terbaru, atau yang dipilih dari riwayat (`?report=<id>`). */
export function WeeklyReports({
  settings,
  reports,
  options,
}: {
  settings: CoachSettingsBundle;
  reports: CoachReportView[];
  options: DayOptions;
}) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const answer = useAnswer(settings, options);
  useAppliedFromSchedule(reports);
  const latest = reports[0];
  const report = reports.find((r) => r.id === params.get('report')) ?? latest;
  const next = (
    <NextReport
      settings={settings.coach}
      options={options}
      reported={reports.map((r) => r.periodStart)}
    />
  );

  if (!report) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <EmptyState
          className="py-6"
          icon={Sparkles}
          title={t('coach.empty.title')}
          description={t('coach.empty.description')}
        />
        {next}
      </div>
    );
  }
  return (
    <ReportView
      key={report.id}
      report={report}
      latest={report.id === latest?.id}
      settings={settings}
      onAnswer={(suggestion, state) => void answer(report, suggestion, state)}
    >
      {next}
      <ReportHistory reports={reports} shownId={report.id} />
    </ReportView>
  );
}

/**
 * Pulang dari formulir jadwal yang benar-benar disimpan (`?applied=<laporan>.<saran>`): sarannya
 * baru sekarang ditandai diterapkan. Pesannya sudah dari formulirnya.
 */
function useAppliedFromSchedule(reports: readonly CoachReportView[]) {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const repo = useRepository('coach_reports');
  const applied = params.get('applied');
  useEffect(() => {
    if (!applied || !repo) return;
    const [id, index] = applied.split('.');
    const report = reports.find((r) => r.id === id);
    const suggestion = report?.suggestions.find((s) => String(s.index) === index);
    if (report && suggestion?.state === null)
      void setSuggestionState({ reports: repo }, report, suggestion, 'applied');
    setParams({}, { replace: true, state: location.state as unknown });
  }, [applied, repo, reports, setParams, location.state]);
}
