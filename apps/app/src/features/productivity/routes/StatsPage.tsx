import { formatMinutes } from '@/shared/format-minutes';
import { sessionsToCsv } from '@lazy-breaker/core';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { ChartColumn, Download, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { CoachSummary } from '@/features/coach';
import { Page } from '@/shared/Page';
import { ActivityIcon } from '../components/ActivityIcon';
import { ScoreBreakdown } from '../components/ScoreBreakdown';
import { StatsSection as Section } from '../components/StatsSection';
import { Heatmap, HourChart, WeekChart } from '../components/StatsCharts';
import { TargetRing } from '../components/TargetRing';
import { formatSpent } from '../lib/spent';
import { csvBlob } from '../lib/stats-format';
import { useTimerStore } from '../lib/timer-store';
import { useStats } from '../lib/use-stats';

const CSV_COLUMNS = [
  'date',
  'start',
  'end',
  'type',
  'source',
  'active',
  'paused',
  'note',
  'rating',
] as const;

export function Component() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const platform = usePlatform();
  const stats = useStats();
  const requestStart = useTimerStore((s) => s.requestStart);

  if (!stats) {
    return (
      <Page title={t('focus.statsTitle')}>
        <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      </Page>
    );
  }

  if (stats.sessions.length === 0) {
    return (
      <Page title={t('focus.statsTitle')}>
        <CoachSummary />
        <EmptyState
          icon={ChartColumn}
          title={t('focus.statsEmptyTitle')}
          description={t('focus.statsEmptyDescription')}
          action={{
            label: t('focus.statsAction'),
            onClick: () => {
              requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false });
              void navigate('/focus?view=log');
            },
          }}
        />
      </Page>
    );
  }

  const typeOf = new Map(stats.types.map((type) => [type.id, type]));
  const todayTypes = Object.entries(stats.todayTotal?.byType ?? {})
    .filter(([, seconds]) => seconds >= 60)
    .sort((a, b) => b[1] - a[1]);
  const weightedToday = (stats.todayTotal?.weightedSeconds ?? 0) / 60;

  const exportCsv = () => {
    const csv = sessionsToCsv(
      stats.sessions,
      stats.types,
      stats.options,
      CSV_COLUMNS.map((c) => t(`focus.stats.csv.${c}`)),
    );
    // Android: lembar bagikan (WebView tidak bisa mengunduh blob); Windows: dialog simpan.
    void platform.fileExport.save({
      name: `lazy-breaker-sesi-${stats.today}.csv`,
      mimeType: 'text/csv',
      data: csvBlob(csv),
    });
  };

  return (
    <Page
      title={t('focus.statsTitle')}
      actions={
        <Button variant="outline" onClick={exportCsv}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          {t('focus.stats.export')}
        </Button>
      }
    >
      <div className="mb-4">
        <CoachSummary />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Section title={t('focus.stats.todayTitle')}>
          <div className="flex flex-wrap items-center gap-5">
            <TargetRing minutes={weightedToday} targetMinutes={stats.targetMinutes} />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">{t('focus.stats.byType')}</h3>
              {todayTypes.length === 0 ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('focus.stats.noSessionsToday')}
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                  {todayTypes.map(([typeId, seconds]) => {
                    const type = typeOf.get(typeId);
                    return (
                      <li key={typeId} className="flex items-center gap-2">
                        <ActivityIcon icon={type?.icon ?? null} color={type?.color ?? null} />
                        <span className="min-w-0 flex-1 truncate">{type?.name}</span>
                        <span className="tabular-nums text-muted-foreground">
                          {formatSpent(seconds, t)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
          <h3 className="mt-4 text-sm font-medium">{t('focus.stats.sessionsTitle')}</h3>
          {stats.todaySessions.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">{t('focus.stats.noSessionsToday')}</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y text-sm">
              {stats.todaySessions.map((s) => {
                const type = typeOf.get(s.activity_type_id);
                const clock = new Intl.DateTimeFormat(i18n.language, {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: stats.options.timeZone,
                }).format(new Date(s.started_at));
                return (
                  <li key={s.id} className="flex items-center gap-2 py-1.5">
                    <span className="w-12 tabular-nums text-muted-foreground">{clock}</span>
                    <span className="min-w-0 flex-1 truncate">{type?.name}</span>
                    <span className="tabular-nums">
                      {s.ended_at === null
                        ? t('focus.stats.running')
                        : formatSpent(s.active_seconds ?? 0, t)}
                    </span>
                    {s.focus_rating !== null ? (
                      <span className="text-xs text-muted-foreground">
                        {t('focus.stats.rating', { rating: s.focus_rating })}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title={t('focus.stats.scoreTitle')}>
          <ScoreBreakdown score={stats.todayScore} />
        </Section>

        <Section title={t('focus.stats.weekTitle')}>
          <p className="mb-2 text-sm text-muted-foreground">
            {t('focus.stats.metDays', { count: stats.week.metDays })}
            {' · '}
            {t('focus.stats.avgScore', { score: stats.averageScore ?? '–' })}
          </p>
          <WeekChart days={stats.week.days} types={stats.types} today={stats.today} />
        </Section>

        <Section title={t('focus.stats.goalsTitle')}>
          {stats.goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('focus.stats.noGoals')}</p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {stats.goals.map((g) => (
                <li key={g.goalId}>
                  <div className="flex justify-between gap-2">
                    <span>
                      {g.activityTypeId
                        ? typeOf.get(g.activityTypeId)?.name
                        : t('focus.settings.allTypes')}{' '}
                      <span className="text-muted-foreground">
                        · {t(`focus.settings.${g.period}`)}
                      </span>
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {t('focus.stats.goalProgress', {
                        done: formatMinutes(g.doneMinutes, t),
                        target: formatMinutes(g.targetMinutes, t),
                      })}
                    </span>
                  </div>
                  <div
                    className="mt-1 h-1.5 overflow-hidden rounded-xs bg-secondary"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(g.ratio * 100)}
                    aria-label={
                      g.activityTypeId
                        ? typeOf.get(g.activityTypeId)?.name
                        : t('focus.settings.allTypes')
                    }
                  >
                    <div className="h-full bg-primary" style={{ width: `${g.ratio * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t('focus.stats.heatmapTitle')}>
          <Heatmap weeks={stats.heatmap} />
          <p className="mt-4 flex items-center gap-2 text-sm">
            <Flame aria-hidden="true" className="size-4 text-primary" strokeWidth={1.75} />
            <span className="font-medium">
              {t('focus.stats.streakCurrent', { count: stats.streak.current })}
            </span>
            <span className="text-muted-foreground">
              · {t('focus.stats.streakBest', { count: stats.streak.best })}
            </span>
          </p>
        </Section>

        <Section title={t('focus.stats.hourlyTitle')}>
          <p className="mb-2 text-xs text-muted-foreground">{t('focus.stats.hourlyHint')}</p>
          <HourChart hourly={stats.hourly} />
          <h3 className="mt-4 text-sm font-medium">{t('focus.stats.ratioTitle')}</h3>
          <p className="text-2xl font-semibold tabular-nums">
            {stats.activeRatio === null ? '–' : `${String(Math.round(stats.activeRatio * 100))}%`}
          </p>
          <p className="text-xs text-muted-foreground">{t('focus.stats.ratioHint')}</p>
        </Section>
      </div>
    </Page>
  );
}
