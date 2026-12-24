import { periodOf, toLocalDay, type FinanceExpenseRow } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { ExpenseList } from '../components/ExpenseList';
import { SelectField } from '../components/Fields';
import { formatFullDay, formatPeriod, formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Semua uang keluar satu periode, per hari, bisa disaring per pos (T2). */
export function Component() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const state = useFinance();
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  if (!state) {
    return (
      <Page title={t('finance.expenses.title')} backTo="/finance">
        <Skeleton className="h-40 w-full" />
      </Page>
    );
  }
  const dayOf = (e: FinanceExpenseRow) => toLocalDay(e.spent_at, state.timeZone);
  const live = state.rows.expenses.filter((e) => e.deleted_at === null);
  const periods = new Map(
    [state.period, ...live.map((e) => periodOf(dayOf(e), state.payday))].map((p) => [p.start, p]),
  );
  const period = periods.get(params.get('period') ?? '') ?? state.period;
  const pocket = params.get('pocket') ?? '';
  const inPeriod = live.filter((e) => dayOf(e) >= period.start && dayOf(e) <= period.end);
  // Memilih pos induk ikut menampilkan sub-posnya, sama seperti angka di halaman Keuangan.
  const family = new Set(
    state.rows.pockets.filter((p) => p.id === pocket || p.parent_id === pocket).map((p) => p.id),
  );
  const shown = inPeriod
    .filter((e) => pocket === '' || family.has(e.pocket_id))
    .sort((a, b) => b.spent_at.localeCompare(a.spent_at));
  const days = new Map<string, FinanceExpenseRow[]>();
  for (const e of shown) days.set(dayOf(e), [...(days.get(dayOf(e)) ?? []), e]);
  const nameOf = (id: string) => state.rows.pockets.find((p) => p.id === id)?.name ?? '—';
  const set = (key: string, value: string) =>
    setParams(
      (prev) => {
        if (value) prev.set(key, value);
        else prev.delete(key);
        return prev;
      },
      { replace: true },
    );
  const back = `/finance/expenses${params.size > 0 ? `?${params.toString()}` : ''}`;

  return (
    <Page
      title={t('finance.expenses.title')}
      description={t('finance.expenses.total', {
        amount: formatRupiah(shown.reduce((sum, e) => sum + e.amount, 0)),
      })}
      backTo="/finance"
      actions={
        <Button asChild>
          <Link to="/finance/expense/new">
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('finance.expense.cta')}
          </Link>
        </Button>
      }
    >
      <div className="flex max-w-2xl flex-col gap-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label={t('finance.report.period')}
            value={period.start}
            onChange={(v) => set('period', v)}
          >
            {[...periods.values()]
              .sort((a, b) => b.start.localeCompare(a.start))
              .map((p) => (
                <option key={p.start} value={p.start}>
                  {formatPeriod(p, i18n.language)}
                </option>
              ))}
          </SelectField>
          <SelectField
            label={t('finance.report.col.pocket')}
            value={pocket}
            onChange={(v) => set('pocket', v)}
          >
            <option value="">{t('finance.expenses.allPockets')}</option>
            {state.activePockets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
        </div>
        {shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('finance.expenses.empty')}</p>
        ) : (
          [...days].map(([day, rows]) => (
            <section key={day} aria-label={formatFullDay(day, i18n.language)}>
              <h2 className="mb-2 flex justify-between gap-3 text-sm text-muted-foreground">
                <span>{formatFullDay(day, i18n.language)}</span>
                <span className="tabular-nums">
                  {formatRupiah(rows.reduce((sum, e) => sum + e.amount, 0))}
                </span>
              </h2>
              <ExpenseList expenses={rows} nameOf={nameOf} back={back} />
            </section>
          ))
        )}
      </div>
    </Page>
  );
}
