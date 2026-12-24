import { formatMinutes } from '@/shared/format-minutes';
import type { CoachAction, CoachInsight, CoachMetrics } from '@lazy-breaker/core';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { Bot, Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CoachReportView, StoredSuggestion } from '../lib/data';
import { formatPeriod } from '../lib/format';

export interface ReportActions {
  onApply: (suggestion: StoredSuggestion) => void;
  onDismiss: (suggestion: StoredSuggestion) => void;
  onApplyBase: (minutes: number) => void;
  onDismissReport: () => void;
  /** Jatah dasar saat ini (untuk kartu jatah disarankan). */
  currentBase: number;
  busy: boolean;
}

type Translate = ReturnType<typeof useTranslation>['t'];

function insightText(t: Translate, section: 'wins' | 'patterns', insight: CoachInsight): string {
  return insight.key ? t(`coach.template.${section}.${insight.key}`, insight.params) : insight.text;
}

function actionText(t: Translate, action: CoachAction): string {
  switch (action.type) {
    case 'adjust_base_quota':
    case 'bonus_once':
      return t(`coach.action.${action.type}`, { minutes: action.payload.minutes });
    case 'set_goal':
      return t('coach.action.set_goal', { minutes: action.payload.dailyTargetMinutes });
    case 'add_event':
      return t('coach.action.add_event', {
        title: action.payload.title,
        time: action.payload.startTime,
        minutes: action.payload.durationMinutes,
      });
  }
}

function Stats({ metrics }: { metrics: CoachMetrics }) {
  const { t } = useTranslation();
  const { productivity: p, guard: g, checkins, wake } = metrics;
  const checkinTotal =
    checkins.total.done + checkins.total.late + checkins.total.missed + checkins.total.skipped;
  const items: Array<[string, string]> = [
    [t('coach.stats.productive'), formatMinutes(p.totalMinutes, t)],
    [
      t('coach.stats.targetDays'),
      t('coach.stats.targetDaysValue', { met: p.daysTargetMet, days: metrics.daysCovered }),
    ],
    ...(g.enabled
      ? [
          [
            t('coach.stats.quota'),
            t('coach.stats.quotaValue', {
              used: formatMinutes(g.usedMinutes, t),
              granted: formatMinutes(g.grantedMinutes, t),
            }),
          ] as [string, string],
        ]
      : []),
    ...(checkinTotal > 0
      ? [
          [
            t('coach.stats.checkins'),
            t('coach.stats.checkinsValue', { done: checkins.total.done, total: checkinTotal }),
          ] as [string, string],
        ]
      : []),
    ...(wake.total > 0
      ? [
          [
            t('coach.stats.wake'),
            t('coach.stats.wakeValue', { onTime: wake.onTime, total: wake.total }),
          ] as [string, string],
        ]
      : []),
    [
      t('coach.stats.focus'),
      p.averageFocusRating === null
        ? t('coach.stats.none')
        : t('coach.stats.focusValue', { rating: p.averageFocusRating }),
    ],
    [t('coach.stats.streak'), t('coach.stats.streakValue', { count: p.streakCurrent })],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border bg-card p-4">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-base font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SuggestionCard({
  suggestion,
  actions,
}: {
  suggestion: StoredSuggestion;
  actions: ReportActions;
}) {
  const { t } = useTranslation();
  const title = suggestion.key
    ? t(`coach.template.suggestions.${suggestion.key}.title`, suggestion.params)
    : suggestion.title;
  const detail = suggestion.key
    ? t(`coach.template.suggestions.${suggestion.key}.detail`, suggestion.params)
    : suggestion.detail;
  return (
    <li className="rounded-lg border bg-card p-5">
      <h3 className="font-semibold">{title}</h3>
      {detail ? <p className="mt-1 text-sm text-muted-foreground">{detail}</p> : null}
      {suggestion.action ? (
        <p className="mt-2 text-sm font-medium">{actionText(t, suggestion.action)}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {suggestion.state === 'applied' ? (
          <Badge variant="secondary">
            <Check aria-hidden="true" className="size-3.5" /> {t('coach.applied')}
          </Badge>
        ) : suggestion.state === 'dismissed' ? (
          <Badge variant="outline">{t('coach.dismissed')}</Badge>
        ) : (
          <>
            {suggestion.action ? (
              <Button disabled={actions.busy} onClick={() => actions.onApply(suggestion)}>
                {suggestion.action.type === 'add_event' ? t('coach.openForm') : t('coach.apply')}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              disabled={actions.busy}
              onClick={() => actions.onDismiss(suggestion)}
            >
              <X aria-hidden="true" className="size-4" /> {t('coach.dismiss')}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

export function ReportView({
  report,
  actions,
}: {
  report: CoachReportView;
  actions: ReportActions;
}) {
  const { t, i18n } = useTranslation();
  const metrics = report.metrics;
  const isAi = report.summary.trim() !== '';
  const summary = isAi
    ? report.summary
    : metrics && metrics.productivity.totalMinutes > 0
      ? t('coach.template.summary', {
          minutes: metrics.productivity.totalMinutes,
          met: metrics.productivity.daysTargetMet,
          days: metrics.daysCovered,
        })
      : t('coach.template.summaryEmpty');
  const hasBaseSuggestion = report.suggestions.some((s) => s.action?.type === 'adjust_base_quota');
  const base = report.suggestedBaseQuotaMinutes;
  const showBase =
    base !== null &&
    !hasBaseSuggestion &&
    base !== actions.currentBase &&
    report.status !== 'dismissed';

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{formatPeriod(report.periodStart, report.periodEnd, i18n.language)}</CardTitle>
          <Badge variant={isAi ? 'default' : 'secondary'}>
            {isAi ? (
              <>
                <Bot aria-hidden="true" className="size-3.5" /> {t('coach.report.aiBadge')}
              </>
            ) : (
              t('coach.report.templateBadge')
            )}
          </Badge>
        </div>
        {metrics ? (
          <CardDescription>
            {t('coach.report.daysCovered', { count: metrics.daysCovered })}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {metrics ? (
          <section aria-labelledby={`numbers-${report.id}`}>
            <h2 id={`numbers-${report.id}`} className="mb-2 text-base font-semibold">
              {t('coach.report.numbersTitle')}
            </h2>
            <Stats metrics={metrics} />
          </section>
        ) : null}

        <section className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {isAi ? t('coach.report.aiNote') : t('coach.report.templateNote')}
          </p>
          <p className="leading-relaxed">{summary}</p>
        </section>

        {report.wins.length > 0 ? (
          <section>
            <h2 className="mb-1 text-base font-semibold">{t('coach.report.winsTitle')}</h2>
            <ul className="list-disc pl-5 text-sm">
              {report.wins.map((w, i) => (
                <li key={i}>{insightText(t, 'wins', w)}</li>
              ))}
            </ul>
          </section>
        ) : null}
        {report.patterns.length > 0 ? (
          <section>
            <h2 className="mb-1 text-base font-semibold">{t('coach.report.patternsTitle')}</h2>
            <ul className="list-disc pl-5 text-sm">
              {report.patterns.map((p, i) => (
                <li key={i}>{insightText(t, 'patterns', p)}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {report.suggestions.length > 0 || showBase ? (
          <section>
            <h2 className="mb-2 text-base font-semibold">{t('coach.report.suggestionsTitle')}</h2>
            <ul className="flex flex-col gap-3">
              {showBase ? (
                <li className="rounded-lg border bg-card p-5">
                  <h3 className="font-semibold">{t('coach.baseQuota.title')}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('coach.baseQuota.body', { suggested: base, current: actions.currentBase })}
                  </p>
                  <Button
                    className="mt-3"
                    disabled={actions.busy}
                    onClick={() => actions.onApplyBase(base)}
                  >
                    {t('coach.apply')}
                  </Button>
                </li>
              ) : null}
              {report.suggestions.map((s) => (
                <SuggestionCard key={s.index} suggestion={s} actions={actions} />
              ))}
            </ul>
          </section>
        ) : null}

        {report.status === 'new' ? (
          <Button
            variant="outline"
            className="self-start"
            disabled={actions.busy}
            onClick={actions.onDismissReport}
          >
            {t('coach.report.dismissAll')}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
