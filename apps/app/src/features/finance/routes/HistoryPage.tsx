import {
  financeHistory,
  historyDays,
  periodOf,
  spendingByPocket,
  type HistoryEntry,
} from '@lazy-breaker/core';
import { Button, Section, Skeleton } from '@lazy-breaker/ui';
import { Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { ListToolbar, SearchField } from '@/shared/ListControls';
import { Page } from '@/shared/Page';
import { SelectField } from '@/shared/SelectField';
import { useBackState, type BackState } from '@/shared/use-back-to';
import { ReceiptPicture } from '@/shared/pictures/ReceiptPicture';
import { HistoryRows } from '../components/HistoryRows';
import { MoveSheet, type MoveIntent } from '../components/MoveSheet';
import { SpendingBars } from '../components/SpendingBars';
import { entryText } from '../lib/entry-text';
import { formatHistoryDay, formatPeriod, formatRupiah } from '../lib/format';
import { pocketName } from '../lib/pockets';
import { useFinance } from '../lib/use-finance';

const VIEWS = ['all', 'out', 'in'] as const;
type View = (typeof VIEWS)[number];
const ALL = 'all';
const PAGE = 60;

/** Riwayat (12 §5): uang keluar, masuk, dan pindah dalam satu daftar yang bisa dicari. */
export function Component() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { state: locationState } = useLocation() as { state: unknown };
  const origin = useBackState();
  const state = useFinance();
  const [move, setMove] = useState<MoveIntent | null>(null);
  const [limit, setLimit] = useState(PAGE);
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  const backTo = origin?.back ?? '/finance';
  if (!state) {
    return (
      <Page picture={<ReceiptPicture />} title={t('finance.history.title')} backTo={backTo}>
        <Skeleton className="h-40 w-full" />
      </Page>
    );
  }

  const set = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true, state: locationState },
    );
  const view: View = VIEWS.find((v) => v === params.get('view')) ?? 'all';
  const text = params.get('q') ?? '';
  const words = text.toLocaleLowerCase(i18n.language).split(/\s+/).filter(Boolean);
  const pocket = state.rows.pockets.find((p) => p.id === params.get('pocket'))?.id ?? null;
  // Memilih pos induk ikut menampilkan sub-posnya, sama seperti angka di halaman Keuangan.
  const family = new Set(
    state.rows.pockets.filter((p) => p.id === pocket || p.parent_id === pocket).map((p) => p.id),
  );

  const entries = financeHistory(state.rows, state.timeZone);
  const periodOfDay = (day: string) => periodOf(day, state.payday);
  const periods = new Map(
    [state.period, ...entries.map((e) => periodOfDay(e.day))].map((p) => [p.start, p]),
  );
  const asked = params.get('period') ?? '';
  // Yang dicari sering dari bulan lain, jadi mencari tidak dibatasi bulan ini.
  const chosen =
    asked === ALL || periods.has(asked) ? asked : words.length > 0 ? ALL : state.period.start;
  const period = periods.get(chosen);

  const inPocket = (e: HistoryEntry) =>
    pocket === null ||
    (e.kind === 'out' && family.has(e.row.pocket_id)) ||
    (e.kind === 'move' &&
      (family.has(e.row.from_pocket_id ?? '') || family.has(e.row.to_pocket_id ?? '')));
  const matches = (e: HistoryEntry) => {
    if (words.length === 0) return true;
    const { title, about, amount } = entryText(e, state, t, i18n.language);
    // "25000" dan "25.000" sama-sama menemukan Rp25.000.
    const hay = `${title} ${about ?? ''} ${amount} ${e.row.amount}`.toLocaleLowerCase(
      i18n.language,
    );
    return words.every((w) => hay.includes(w));
  };
  const shown = entries.filter(
    (e) =>
      (view === 'all' || e.kind === view) &&
      (!period || periodOfDay(e.day).start === period.start) &&
      inPocket(e) &&
      matches(e),
  );
  const total = (kind: HistoryEntry['kind']) =>
    shown.reduce((sum, e) => (e.kind === kind ? sum + e.row.amount : sum), 0);
  const [spent, income] = [total('out'), total('in')];
  const spending = period
    ? spendingByPocket(state.rows.pockets, state.rows.expenses, period, state.timeZone)
    : [];
  const query = params.toString();
  const back: BackState = {
    back: `/finance/history${query ? `?${query}` : ''}`,
    origin,
  };
  const recordIncome = view === 'in';

  return (
    <Page
      picture={<ReceiptPicture />}
      title={t('finance.history.title')}
      description={
        income > 0 && spent > 0
          ? t('finance.home.incomeSpent', {
              income: formatRupiah(income),
              spent: formatRupiah(spent),
            })
          : t(income > 0 ? 'finance.history.in' : 'finance.history.out', {
              amount: formatRupiah(income || spent),
            })
      }
      backTo={backTo}
      actions={
        <Button asChild>
          <Link to={`/finance/${recordIncome ? 'income' : 'expense'}/new`} state={back}>
            {recordIncome ? (
              <Plus aria-hidden="true" strokeWidth={1.75} />
            ) : (
              <Minus aria-hidden="true" strokeWidth={1.75} />
            )}
            {t(recordIncome ? 'finance.income.title' : 'finance.expense.title')}
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <ChoiceGroup
              variant="tabs"
              name="history-view"
              legend={t('finance.history.show')}
              value={view}
              onChange={(v) => set('view', v === 'all' ? '' : v)}
              options={VIEWS.map((v) => ({ value: v, labelKey: `finance.history.view.${v}` }))}
            />
            <ListToolbar className="flex-1 flex-wrap">
              <SearchField
                className="flex-[2_1_9rem]"
                label={t('finance.history.search')}
                value={text}
                onChange={(v) => set('q', v)}
              />
              <SelectField
                hideLabel
                className="flex-[1_0_auto] lg:flex-none"
                label={t('finance.history.period')}
                value={chosen}
                onChange={(v) => set('period', v)}
              >
                {[...periods.values()]
                  .sort((a, b) => b.start.localeCompare(a.start))
                  .map((p) => (
                    <option key={p.start} value={p.start}>
                      {formatPeriod(p, i18n.language)}
                    </option>
                  ))}
                <option value={ALL}>{t('finance.history.everyPeriod')}</option>
              </SelectField>
            </ListToolbar>
          </div>
          {pocket ? (
            <Button
              variant="secondary"
              size="sm"
              className="min-w-0 self-start"
              aria-label={t('finance.history.clearPocket', {
                name: pocketName(state.rows, pocket),
              })}
              onClick={() => set('pocket', '')}
            >
              <span className="min-w-0 truncate">{pocketName(state.rows, pocket)}</span>
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Button>
          ) : null}
          {shown.length === 0 ? (
            <p className="border-t py-4 text-sm text-muted-foreground">
              {words.length > 0
                ? t('finance.history.noMatch', { text: text.trim() })
                : t('finance.history.empty')}
            </p>
          ) : (
            historyDays(shown.slice(0, limit)).map((day) => (
              <Section
                key={day.day}
                id={`history-${day.day}`}
                title={formatHistoryDay(day.day, state.today, i18n.language, t)}
                action={
                  day.entries.filter((e) => e.kind === 'out').length > 1 ? (
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {formatRupiah(day.spent)}
                    </span>
                  ) : null
                }
              >
                <HistoryRows
                  state={state}
                  entries={day.entries}
                  back={back}
                  onMove={(existing) => setMove({ existing })}
                />
              </Section>
            ))
          )}
          {shown.length > limit ? (
            <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>
              {t('finance.history.more')}
            </Button>
          ) : null}
        </div>
        {spending.length > 0 && view !== 'in' ? (
          // Di HP pertanyaan ini dijawab halaman Laporan; di sini daftarnya yang dicari.
          <Section id="history-pockets" className="max-lg:hidden" title={t('finance.report.where')}>
            <SpendingBars
              state={state}
              spending={spending}
              current={pocket}
              back={origin}
              hrefOf={(id) => {
                const next = new URLSearchParams(params);
                if (id === pocket) next.delete('pocket');
                else next.set('pocket', id);
                return `?${next.toString()}`;
              }}
            />
          </Section>
        ) : null}
      </div>
      <MoveSheet state={state} intent={move} onClose={() => setMove(null)} />
    </Page>
  );
}
