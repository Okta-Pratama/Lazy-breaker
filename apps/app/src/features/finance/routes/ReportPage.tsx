import {
  expensesToCsv,
  financeReport,
  goalIds,
  spendingByPocket,
  toLocalDay,
} from '@lazy-breaker/core';
import { Button, cn, EmptyState, ListRow, Panel, Section, Skeleton } from '@lazy-breaker/ui';
import { ChartColumn, Download } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useSearchParams } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';
import { SelectField } from '@/shared/SelectField';
import { useBackState } from '@/shared/use-back-to';
import { MonthBars } from '../components/MonthBars';
import { SpendingBars } from '../components/SpendingBars';
import { formatPercent, formatPeriod, formatRupiah } from '../lib/format';
import { pocketName } from '../lib/pockets';
import { useFinance } from '../lib/use-finance';

const PERIODS = 6;

/** Laporan (12 §5): uang habis ke mana, enam bulan terakhir, dan pos yang lewat batas. */
export function Component() {
  const { t, i18n } = useTranslation();
  const platform = usePlatform();
  const [params, setParams] = useSearchParams();
  const { state: locationState } = useLocation() as { state: unknown };
  const origin = useBackState();
  const backTo = origin?.back ?? '/finance';
  const state = useFinance();
  const report = useMemo(
    () =>
      state
        ? financeReport(state.rows, {
            payday: state.payday,
            today: state.today,
            timeZone: state.timeZone,
            ...goalIds(state.rows.goals),
            periods: PERIODS,
          })
        : undefined,
    [state],
  );
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  if (!state || !report) {
    return (
      <Page title={t('finance.report.title')} backTo={backTo}>
        <Skeleton className="h-40 w-full" />
      </Page>
    );
  }
  const { periods } = report;
  const chosen = periods.find((p) => p.period.start === params.get('period')) ?? periods.at(-1);
  if (!chosen) {
    return (
      <Page title={t('finance.report.title')} backTo={backTo}>
        <EmptyState
          icon={ChartColumn}
          title={t('finance.report.emptyTitle')}
          description={t('finance.report.empty')}
        />
      </Page>
    );
  }

  const { period, income, spent, pockets } = chosen;
  const spending = spendingByPocket(
    state.rows.pockets,
    state.rows.expenses,
    period,
    state.timeZone,
  );
  const before = periods[periods.indexOf(chosen) - 1];
  const finished = period.start < state.period.start;
  const left = income - spent;
  const overNow = (id: string) => Math.max(0, -(pockets[id]?.remaining ?? 0));
  const timesOver = new Map(report.overruns.map((o) => [o.pocketId, o.count]));
  const over = state.activePockets.filter(
    (p) =>
      timesOver.has(p.id) ||
      // Induk yang minus karena sub-posnya tidak dihitung dua kali.
      (overNow(p.id) > 0 &&
        !state.activePockets.some((c) => c.parent_id === p.id && overNow(c.id) > 0)),
  );

  const exportCsv = () => {
    const csv = expensesToCsv(
      state.rows.expenses.filter((e) => {
        const day = toLocalDay(e.spent_at, state.timeZone);
        return day >= period.start && day <= period.end;
      }),
      {
        headers: [
          t('finance.report.col.time'),
          t('finance.report.col.pocket'),
          t('finance.report.col.amount'),
          t('finance.report.col.note'),
        ],
        pocketName: (id) => pocketName(state.rows, id),
        timeZone: state.timeZone,
      },
    );
    void platform.fileExport.save({
      name: `keuangan-${period.start}_${period.end}.csv`,
      mimeType: 'text/csv',
      data: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    });
  };

  return (
    <Page
      title={t('finance.report.title')}
      backTo={backTo}
      actions={
        <SelectField
          hideLabel
          label={t('finance.history.period')}
          value={period.start}
          onChange={(value) =>
            setParams({ period: value }, { replace: true, state: locationState })
          }
        >
          {[...periods].reverse().map((p) => (
            <option key={p.period.start} value={p.period.start}>
              {formatPeriod(p.period, i18n.language)}
            </option>
          ))}
        </SelectField>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-10">
          <Panel aria-labelledby="report-label report-spent" className="@container">
            <p id="report-label" className="text-sm font-medium text-muted-foreground">
              {t('finance.home.out')}
            </p>
            <h2
              id="report-spent"
              className="main-figure my-1 leading-[1.2] font-semibold tracking-tight tabular-nums"
            >
              {formatRupiah(spent)}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(left < 0 ? 'finance.report.minus' : 'finance.report.plus', {
                income: formatRupiah(income),
                left: formatRupiah(Math.abs(left)),
              })}
            </p>
            {finished && before && before.spent > 0 && before.spent !== spent ? (
              <p className="text-sm text-muted-foreground">
                {t(spent > before.spent ? 'finance.report.more' : 'finance.report.less', {
                  amount: formatRupiah(Math.abs(spent - before.spent)),
                  period: formatPeriod(before.period, i18n.language),
                })}
              </p>
            ) : null}
          </Panel>
          <Section id="report-where" title={t('finance.report.where')}>
            {spending.length === 0 ? (
              <p className="border-t py-4 text-sm text-muted-foreground">
                {t('finance.report.nothing')}
              </p>
            ) : (
              <SpendingBars
                state={state}
                spending={spending}
                hrefOf={(id) => `/finance/history?pocket=${id}&period=${period.start}`}
                back={{
                  back: `/finance/report?period=${period.start}`,
                  origin,
                }}
                noteOf={(row) => {
                  const remaining = pockets[row.pocketId]?.remaining;
                  const share = t('finance.report.share', {
                    percent: formatPercent(Math.round((row.amount / spent) * 100) * 100),
                  });
                  return (
                    <span className="flex flex-wrap justify-between gap-x-4">
                      <span>{share}</span>
                      {remaining === undefined ? null : (
                        <span
                          className={cn(
                            'tabular-nums',
                            remaining < 0 && 'font-medium text-destructive',
                          )}
                        >
                          {t(remaining < 0 ? 'finance.home.over' : 'finance.home.left', {
                            amount: formatRupiah(Math.abs(remaining)),
                          })}
                        </span>
                      )}
                    </span>
                  );
                }}
              />
            )}
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          {periods.length > 1 ? (
            <Section
              id="report-months"
              title={t('finance.report.months', { count: periods.length })}
            >
              <MonthBars periods={periods} />
            </Section>
          ) : null}
          <Section id="report-over" title={t('finance.report.overTitle')}>
            {over.length === 0 ? (
              <p className="border-t py-4 text-sm text-muted-foreground">
                {t('finance.report.overNone')}
              </p>
            ) : (
              <ul className="divide-y border-t">
                {over.map((p) => {
                  const count = timesOver.get(p.id) ?? 0;
                  return (
                    <ListRow
                      key={p.id}
                      title={p.name}
                      note={count > 0 ? t('finance.report.overCount', { count }) : null}
                      trailing={
                        overNow(p.id) > 0 ? (
                          <span className="font-medium text-destructive">
                            {formatRupiah(overNow(p.id))}
                          </span>
                        ) : null
                      }
                    />
                  );
                })}
              </ul>
            )}
          </Section>
          {spent > 0 ? (
            <div>
              <Button variant="outline" onClick={exportCsv}>
                <Download aria-hidden="true" strokeWidth={1.75} />
                {t('finance.report.export')}
              </Button>
              <p className="mt-2 text-sm text-muted-foreground">{t('finance.report.exportHint')}</p>
            </div>
          ) : null}
        </div>
      </div>
    </Page>
  );
}
