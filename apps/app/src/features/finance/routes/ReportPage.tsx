import { expensesToCsv, financeReport, toLocalDay } from '@lazy-breaker/core';
import { Button, cn, Skeleton } from '@lazy-breaker/ui';
import { AlertTriangle, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';
import { SelectField } from '../components/Fields';
import { formatPeriod, formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

const PERIODS = 6;

/** Laporan (12 §5): rencana vs realisasi per pos, tren 6 periode, pos yang sering lewat batas, CSV. */
export function Component() {
  const { t, i18n } = useTranslation();
  const platform = usePlatform();
  const state = useFinance();
  const report = useMemo(
    () =>
      state
        ? financeReport(state.rows, {
            payday: state.payday,
            today: state.today,
            timeZone: state.timeZone,
            activeGoalIds: new Set(state.goals.map((g) => g.goal.id)),
            periods: PERIODS,
          })
        : undefined,
    [state],
  );
  const [chosen, setChosen] = useState<string | null>(null);
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  if (!state || !report) {
    return (
      <Page title={t('finance.report.title')} backTo="/finance">
        <Skeleton className="h-40 w-full" />
      </Page>
    );
  }

  const selected =
    report.periods.find((p) => p.period.start === chosen) ??
    report.periods[report.periods.length - 1];
  const nameOf = (id: string) => state.rows.pockets.find((p) => p.id === id)?.name ?? '—';
  const maxIncome = Math.max(1, ...report.periods.map((p) => Math.max(p.income, p.spent)));

  const exportCsv = () => {
    if (!selected) return;
    const { start, end } = selected.period;
    const csv = expensesToCsv(
      state.rows.expenses.filter((e) => {
        const day = toLocalDay(e.spent_at, state.timeZone);
        return day >= start && day <= end;
      }),
      {
        headers: [
          t('finance.report.col.time'),
          t('finance.report.col.pocket'),
          t('finance.report.col.amount'),
          t('finance.report.col.note'),
        ],
        pocketName: nameOf,
        timeZone: state.timeZone,
      },
    );
    void platform.fileExport.save({
      name: `keuangan-${start}_${end}.csv`,
      mimeType: 'text/csv',
      data: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    });
  };

  return (
    <Page
      title={t('finance.report.title')}
      description={t('finance.report.description')}
      backTo="/finance"
    >
      {report.periods.length === 0 || !selected ? (
        <p className="text-sm text-muted-foreground">{t('finance.report.empty')}</p>
      ) : (
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-end gap-3">
            <SelectField
              label={t('finance.report.period')}
              value={selected.period.start}
              onChange={setChosen}
              className="min-w-56"
            >
              {[...report.periods].reverse().map((p) => (
                <option key={p.period.start} value={p.period.start}>
                  {formatPeriod(p.period, i18n.language)}
                </option>
              ))}
            </SelectField>
            <Button variant="outline" onClick={exportCsv}>
              <Download aria-hidden="true" strokeWidth={1.75} />
              {t('finance.report.export')}
            </Button>
          </div>

          <section aria-labelledby="report-pockets">
            <h2 id="report-pockets" className="text-base font-semibold tracking-tight">
              {t('finance.report.planVsActual')}
            </h2>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 font-medium">
                      {t('finance.report.col.pocket')}
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      {t('finance.report.col.plan')}
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      {t('finance.report.col.spent')}
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      {t('finance.report.col.remaining')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {state.activePockets
                    .map((p) => [p, selected.pockets[p.id]] as const)
                    .filter(
                      (pair): pair is readonly [(typeof pair)[0], NonNullable<(typeof pair)[1]>] =>
                        pair[1] !== undefined,
                    )
                    .map(([p, row]) => {
                      const over = row.remaining < 0;
                      return (
                        <tr key={p.id} className="border-t">
                          <th
                            scope="row"
                            className={cn(
                              'py-2 text-left font-medium',
                              p.parent_id && 'pl-4 font-normal',
                            )}
                          >
                            {p.name}
                          </th>
                          <td className="py-2 text-right tabular-nums">{formatRupiah(row.plan)}</td>
                          <td className="py-2 text-right tabular-nums">
                            {formatRupiah(row.spent)}
                          </td>
                          <td
                            className={cn(
                              'py-2 text-right tabular-nums',
                              over && 'font-medium text-destructive',
                            )}
                          >
                            {over ? (
                              <AlertTriangle
                                aria-label={t('finance.report.overLabel')}
                                className="mr-1 inline size-3.5"
                                strokeWidth={1.75}
                              />
                            ) : null}
                            {formatRupiah(row.remaining)}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="report-trend">
            <h2 id="report-trend" className="text-base font-semibold tracking-tight">
              {t('finance.report.trend', { count: report.periods.length })}
            </h2>
            <table className="mt-2 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="py-2 font-medium">
                    {t('finance.report.period')}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    {t('finance.report.col.income')}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    {t('finance.report.col.spent')}
                  </th>
                  <th scope="col" className="hidden w-1/3 py-2 sm:table-cell">
                    <span className="sr-only">{t('finance.report.col.share')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.periods.map((p) => (
                  <tr key={p.period.start} className="border-t">
                    <th scope="row" className="py-2 text-left font-normal">
                      {formatPeriod(p.period, i18n.language)}
                    </th>
                    <td className="py-2 text-right tabular-nums">{formatRupiah(p.income)}</td>
                    <td className="py-2 text-right tabular-nums">{formatRupiah(p.spent)}</td>
                    <td className="hidden py-2 pl-4 sm:table-cell" aria-hidden="true">
                      <div className="h-2 overflow-hidden rounded-xs bg-secondary">
                        <div
                          className={cn(
                            'h-full',
                            p.spent > p.income ? 'bg-destructive' : 'bg-primary',
                          )}
                          style={{ width: `${Math.min(100, (p.spent / maxIncome) * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-labelledby="report-over">
            <h2 id="report-over" className="text-base font-semibold tracking-tight">
              {t('finance.report.overTitle')}
            </h2>
            {report.overruns.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {t(
                  // Periode berjalan belum dihitung: minusnya masih bisa tertutup.
                  report.periods.some((p) => p.period.start < state.period.start)
                    ? 'finance.report.overNone'
                    : 'finance.report.overPending',
                )}
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {report.overruns.map((o) => (
                  <li key={o.pocketId} className="flex justify-between gap-3">
                    <span>{nameOf(o.pocketId)}</span>
                    <span className="text-muted-foreground">
                      {t('finance.report.overCount', { count: o.count })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Page>
  );
}
