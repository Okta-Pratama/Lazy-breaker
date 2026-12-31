import {
  dailyAllowance,
  financeHistory,
  type FinancePocketRow,
  type PocketBalance,
} from '@lazy-breaker/core';
import {
  Button,
  cn,
  ROW_LINK_CLASS,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
} from '@lazy-breaker/ui';
import { Minus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router';
import { SheetActions } from '@/shared/SheetActions';
import type { BackState } from '@/shared/use-back-to';
import { SplitPicture } from '@/shared/pictures/SplitPicture';
import { formatWhen, formatRupiah } from '../lib/format';
import { pocketName, pocketTotals } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';
import { HistoryRows } from './HistoryRows';
import type { MoveIntent } from './MoveSheet';

const BACK: BackState = { back: '/finance' };
const RECENT = 3;

/** Satu pos dari alamat `?pocket=…`: sisanya, dari mana angkanya, dan yang bisa dilakukan. */
export function PocketSheet({
  state,
  onMove,
}: {
  state: FinanceState;
  onMove: (intent: MoveIntent) => void;
}) {
  const [params, setParams] = useSearchParams();
  const { state: locationState } = useLocation() as { state: unknown };
  const id = params.get('pocket');
  const open = state.activePockets.some((p) => p.id === id);
  // Isinya bertahan selama lembarnya bergerak keluar.
  const [shownId, setShownId] = useState(id);
  if (open && id !== shownId) setShownId(id);
  const pocket = state.activePockets.find((p) => p.id === shownId);
  const close = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('pocket');
        return next;
      },
      { replace: true, preventScrollReset: true, state: locationState },
    );
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <SheetContent desktop="right">
        {pocket ? (
          <PocketDetail
            key={pocket.id}
            state={state}
            pocket={pocket}
            onMove={(intent) => {
              close();
              onMove(intent);
            }}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function PocketDetail({
  state,
  pocket,
  onMove,
}: {
  state: FinanceState;
  pocket: FinancePocketRow;
  onMove: (intent: MoveIntent) => void;
}) {
  const { t, i18n } = useTranslation();
  const { children, spent, remaining } = pocketTotals(state, pocket);
  const own = state.balances.pockets[pocket.id]?.own ?? 0;
  const over = remaining < 0;
  const family = new Set([pocket.id, ...children.map((c) => c.id)]);
  const sum = (key: 'allocated' | 'carried' | 'transferIn' | 'transferOut') =>
    [...family].reduce((n, id) => n + (state.balances.pockets[id]?.[key] ?? 0), 0);
  const perDay = pocket.is_daily
    ? dailyAllowance(remaining, state.daysLeft, state.settings.dailyRoundTo)
    : null;
  const recent = financeHistory(
    {
      expenses: state.rows.expenses.filter((e) => family.has(e.pocket_id)),
      incomes: [],
      transfers: state.rows.transfers.filter(
        (x) => family.has(x.from_pocket_id ?? '') || family.has(x.to_pocket_id ?? ''),
      ),
    },
    state.timeZone,
  ).slice(0, RECENT);
  const facts: { label: string; value: string }[] = [
    ...(
      [
        ['finance.pocket.allocated', sum('allocated')],
        ['finance.pocket.carried', sum('carried')],
        ['finance.pocket.movedIn', sum('transferIn')],
        ['finance.pocket.movedOut', -sum('transferOut')],
        ['finance.pocket.spent', -spent],
      ] satisfies [string, number][]
    )
      .filter(([, value]) => value !== 0)
      .map(([key, value]) => ({ label: t(key), value: formatRupiah(value) })),
    ...(pocket.due_day === null
      ? []
      : [{ label: t('finance.rules.dueDay'), value: String(pocket.due_day) }]),
    {
      label: t('finance.rules.rollover'),
      value: t(`finance.rules.rolloverTo.${pocket.rollover}`),
    },
  ];
  const canSpend = children.length === 0 || own > 0;

  return (
    <>
      <SheetHeader picture={<SplitPicture />} closeLabel={t('common.close')}>
        {pocket.name}
      </SheetHeader>
      <SheetDescription className={pocket.parent_id ? 'mt-0' : 'sr-only'}>
        {pocket.parent_id
          ? t('finance.pocket.partOf', { name: pocketName(state.rows, pocket.parent_id) })
          : t('finance.pocket.about')}
      </SheetDescription>
      <div className="@container">
        <p className="text-sm text-muted-foreground">
          {t(over ? 'finance.pocket.overLabel' : 'finance.pocket.leftLabel')}
        </p>
        <p
          className={cn(
            'main-figure my-1 leading-[1.2] font-semibold tracking-tight tabular-nums',
            over && 'text-destructive',
          )}
        >
          {formatRupiah(Math.abs(remaining))}
        </p>
        {over ? (
          <Button
            variant="outline"
            className="mt-3"
            onClick={() =>
              onMove({ to: worst(state, pocket, children), amounts: [Math.max(0, -remaining)] })
            }
          >
            {t('finance.pocket.cover')}
          </Button>
        ) : perDay !== null ? (
          <p className="text-sm text-muted-foreground">
            {t('finance.pocket.perDay', { amount: formatRupiah(perDay), count: state.daysLeft })}
          </p>
        ) : null}
      </div>
      {children.length > 0 ? (
        <ul className="divide-y border-y text-sm">
          {children.map((child) => {
            const left = state.balances.pockets[child.id]?.total ?? 0;
            return (
              <li key={child.id} className="relative flex flex-wrap justify-between gap-x-4 py-3">
                <Link
                  to={`?pocket=${child.id}`}
                  replace
                  preventScrollReset
                  className={`min-w-0 flex-[1_1_7rem] wrap-break-word ${ROW_LINK_CLASS}`}
                >
                  {child.name}
                </Link>
                <span className={cn('tabular-nums', left < 0 && 'font-medium text-destructive')}>
                  {formatRupiah(left)}
                </span>
              </li>
            );
          })}
          {own === 0 ? null : (
            <li className="flex flex-wrap justify-between gap-x-4 py-3 text-muted-foreground">
              <span>{t('finance.pocket.rest', { name: pocket.name })}</span>
              <span className="tabular-nums">{formatRupiah(own)}</span>
            </li>
          )}
        </ul>
      ) : null}
      <section aria-labelledby="pocket-facts">
        <h3 id="pocket-facts" className="mb-2 text-sm font-medium">
          {t('finance.pocket.facts')}
        </h3>
        <dl className="flex flex-col gap-2 text-sm">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {recent.length > 0 ? (
        <section aria-labelledby="pocket-recent">
          <div className="mb-2 flex items-center justify-between gap-4 text-sm">
            <h3 id="pocket-recent" className="font-medium">
              {t('finance.history.title')}
            </h3>
            <Button asChild variant="link" size="link" className="px-0">
              <Link to={`/finance/history?pocket=${pocket.id}`} state={BACK}>
                {t('finance.history.all')}
              </Link>
            </Button>
          </div>
          <HistoryRows
            state={state}
            entries={recent}
            back={BACK}
            when={(e) => formatWhen(e.day, state.today, i18n.language, t)}
            onMove={(existing) => onMove({ existing })}
          />
        </section>
      ) : null}
      <SheetActions
        danger={
          <Button asChild variant="ghost" className="text-muted-foreground">
            <Link to={`/finance/rules?pocket=${pocket.id}`} state={BACK}>
              {t('finance.pocket.edit')}
            </Link>
          </Button>
        }
      >
        <Button
          variant="outline"
          onClick={() => onMove(own > 0 ? { from: pocket.id } : { to: pocket.id })}
        >
          {t('finance.move.title')}
        </Button>
        {canSpend ? (
          <Button asChild>
            <Link to={`/finance/expense/new?pocket=${pocket.id}`} state={BACK}>
              <Minus aria-hidden="true" strokeWidth={1.75} />
              {t('finance.home.out')}
            </Link>
          </Button>
        ) : null}
      </SheetActions>
    </>
  );
}

/** Pos yang paling kekurangan di dalam pos ini: ke sanalah uang penutupnya dikirim. */
function worst(
  state: FinanceState,
  pocket: FinancePocketRow,
  children: readonly FinancePocketRow[],
): string {
  const own = (b: PocketBalance | undefined) => b?.own ?? 0;
  return (
    [pocket, ...children].sort(
      (a, b) => own(state.balances.pockets[a.id]) - own(state.balances.pockets[b.id]),
    )[0]?.id ?? pocket.id
  );
}
