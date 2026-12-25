import { productiveDay, type CoachSettings } from '@lazy-breaker/core';
import { Button, EmptyState } from '@lazy-breaker/ui';
import { Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { newScheduleLink } from '@/features/schedule';
import { Page } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { useOnline } from '@/shared/use-online';
import { CoachSettingsCard } from '../components/CoachSettingsCard';
import { OptInCard } from '../components/OptInCard';
import { ReportHistory } from '../components/ReportHistory';
import { ReportView, type ReportActions } from '../components/ReportView';
import {
  applySuggestedBase,
  applySuggestion,
  dismissReport,
  setSuggestionState,
  type CoachActionContext,
} from '../lib/apply';
import {
  updateCoachSettings,
  useCoachReports,
  useCoachSettings,
  type CoachReportView,
  type StoredSuggestion,
} from '../lib/data';

type Message = 'created' | 'exists' | 'disabled' | 'offline' | 'error' | 'applyFailed';

export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { db, session, coach, engine } = useData();
  const userId = session?.userId;
  const profile = useProfile();
  const settings = useCoachSettings();
  const reports = useCoachReports();
  const settingsRepo = useRepository('user_settings');
  const ledgerRepo = useRepository('quota_ledger');
  const reportsRepo = useRepository('coach_reports');
  const online = useOnline();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  if (!settings || !reports || !userId || !settingsRepo) {
    return (
      <Page title={t('coach.title')} backTo="/focus/stats">
        {null}
      </Page>
    );
  }

  const changeSettings = (patch: Partial<CoachSettings>) =>
    void updateCoachSettings(db, settingsRepo, userId, patch);

  const actionContext = (): CoachActionContext | null =>
    ledgerRepo && reportsRepo && profile
      ? {
          db,
          userId,
          settings: settingsRepo,
          ledger: ledgerRepo,
          reports: reportsRepo,
          today: productiveDay(new Date(), {
            timeZone: profile.timezone,
            dayStart: profile.day_start_time,
          }),
        }
      : null;

  async function act(run: (ctx: CoachActionContext) => Promise<void>) {
    const ctx = actionContext();
    if (!ctx) return;
    setBusy(true);
    setMessage(null);
    try {
      await run(ctx);
    } catch (error) {
      console.error('Aksi Coach gagal', error);
      setMessage('applyFailed');
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    setGenerating(true);
    setMessage(null);
    const result = await coach.requestWeeklyReport();
    if (result.kind === 'created' || result.kind === 'exists') {
      // Laporan dibuat di server; tarik lewat sync agar muncul di perangkat.
      await engine.syncNow();
      if (result.reportId) setSelectedId(result.reportId);
    }
    setMessage(result.kind);
    setGenerating(false);
  }

  const report: CoachReportView | undefined =
    reports.find((r) => r.id === selectedId) ?? reports[0];

  const actions = (current: CoachReportView): ReportActions => ({
    currentBase: settings.guard.baseDailyMinutes,
    busy,
    onApply: (suggestion: StoredSuggestion) =>
      void act(async (ctx) => {
        await applySuggestion(ctx, current, suggestion);
        if (suggestion.action?.type === 'add_event') {
          const state: BackState = { back: '/coach' };
          void navigate(newScheduleLink(suggestion.action.payload), { state });
        }
      }),
    onDismiss: (suggestion: StoredSuggestion) =>
      void act((ctx) => setSuggestionState(ctx, current, suggestion, 'dismissed')),
    onApplyBase: (minutes: number) => void act((ctx) => applySuggestedBase(ctx, current, minutes)),
    onDismissReport: () => void act((ctx) => dismissReport(ctx, current)),
  });

  const enabled = settings.coach.enabled;
  const generateButton = enabled ? (
    <Button onClick={() => void generate()} disabled={generating || !online}>
      {generating ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
      {generating ? t('coach.generating') : t('coach.generate')}
    </Button>
  ) : null;

  return (
    <Page
      title={t('coach.title')}
      description={t('coach.description')}
      backTo="/focus/stats"
      actions={generateButton}
    >
      <div className="flex flex-col gap-6">
        {message ? (
          <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
            {message === 'applyFailed' ? t('coach.applyFailed') : t(`coach.result.${message}`)}
          </p>
        ) : null}

        {!enabled && reports.length === 0 ? (
          <OptInCard onEnable={(choice) => changeSettings({ enabled: true, ...choice })} />
        ) : (
          <>
            {report ? (
              <ReportView report={report} actions={actions(report)} />
            ) : (
              <EmptyState
                icon={Sparkles}
                title={t('coach.empty.title')}
                description={t('coach.empty.description', {
                  day: t(`coach.days.${String(settings.coach.weeklyDay)}`),
                  time: settings.coach.weeklyTime,
                })}
              />
            )}
            {reports.length > 1 ? (
              <ReportHistory
                reports={reports}
                selectedId={report?.id ?? null}
                onSelect={setSelectedId}
              />
            ) : null}
            <CoachSettingsCard settings={settings.coach} onChange={changeSettings} />
          </>
        )}
      </div>
    </Page>
  );
}
