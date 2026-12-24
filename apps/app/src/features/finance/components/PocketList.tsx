import { dailyAllowance, type FinancePocketRow, type PocketBalance } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';

const planOf = (b: PocketBalance) => b.allocated + b.carried + b.transferIn - b.transferOut;

/** Daftar pos: sisa, terpakai, peringatan lewat batas, sub-pos & rincian saat diketuk (12 §5). */
export function PocketList({ state }: { state: FinanceState }) {
  const top = state.activePockets.filter((p) => p.parent_id === null);
  return (
    <ul className="mt-3 divide-y overflow-hidden rounded-lg border bg-card">
      {top.map((pocket) => (
        <PocketItem key={pocket.id} pocket={pocket} state={state} />
      ))}
    </ul>
  );
}

function totals(state: FinanceState, pocket: FinancePocketRow) {
  const own = state.balances.pockets[pocket.id];
  const children = state.activePockets.filter((p) => p.parent_id === pocket.id);
  const childBalances = children
    .map((c) => state.balances.pockets[c.id])
    .filter((b) => b !== undefined);
  const plan = (own ? planOf(own) : 0) + childBalances.reduce((s, b) => s + planOf(b), 0);
  const spent = (own?.spent ?? 0) + childBalances.reduce((s, b) => s + b.spent, 0);
  return { own, children, plan, spent, remaining: own?.total ?? 0 };
}

function PocketItem({ pocket, state }: { pocket: FinancePocketRow; state: FinanceState }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { own, children, plan, spent, remaining } = totals(state, pocket);
  const detailsId = `pocket-${pocket.id}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors duration-150 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <span className="min-w-0 flex-1">
          <PocketSummary
            name={pocket.name}
            plan={plan}
            spent={spent}
            remaining={remaining}
            note={
              pocket.id === state.buffer?.id && spent === 0 ? t('finance.buffer.note') : undefined
            }
            daily={
              pocket.is_daily
                ? dailyAllowance(remaining, state.daysLeft, state.settings.dailyRoundTo)
                : null
            }
          />
        </span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className={cn(
            'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open ? (
        <div id={detailsId} className="border-t px-4 py-4">
          {children.length > 0 ? (
            <ul className="mb-3 flex flex-col gap-3 border-l-2 pl-3">
              {children.map((child) => {
                const b = state.balances.pockets[child.id];
                if (!b) return null;
                return (
                  <li key={child.id}>
                    <PocketSummary
                      name={child.name}
                      plan={planOf(b)}
                      spent={b.spent}
                      remaining={b.total}
                      daily={
                        child.is_daily
                          ? dailyAllowance(b.total, state.daysLeft, state.settings.dailyRoundTo)
                          : null
                      }
                    />
                  </li>
                );
              })}
            </ul>
          ) : null}
          {own ? (
            <Breakdown name={pocket.name} balance={own} hasChildren={children.length > 0} />
          ) : null}
          <p className="mt-2 text-xs text-muted-foreground">
            {t(`finance.rollover.${pocket.rollover}`)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to={`/finance/expense/new?pocket=${children[0]?.id ?? pocket.id}`}>
                {t('finance.home.recordHere')}
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to={`/finance/expenses?pocket=${pocket.id}`}>{t('finance.expenses.see')}</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export function PocketSummary({
  name,
  plan,
  spent,
  remaining,
  daily,
  note,
}: {
  name: string;
  plan: number;
  spent: number;
  remaining: number;
  daily: number | null;
  /** Pengganti "Terpakai … dari …". */
  note?: string;
}) {
  const { t } = useTranslation();
  const over = remaining < 0;
  const used = plan > 0 ? Math.min(1, spent / plan) : spent > 0 ? 1 : 0;
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-sm font-medium">{name}</span>
        <span
          className={cn('shrink-0 text-sm font-medium tabular-nums', over && 'text-destructive')}
        >
          {formatRupiah(remaining)}
        </span>
      </span>
      <span
        className="mt-1.5 block h-1.5 overflow-hidden rounded-xs bg-secondary"
        aria-hidden="true"
      >
        <span
          className="block h-full"
          style={{
            width: `${used * 100}%`,
            backgroundColor: over ? 'var(--destructive)' : 'var(--primary)',
          }}
        />
      </span>
      <span className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
        <span>
          {note ??
            t('finance.home.spentOf', { spent: formatRupiah(spent), plan: formatRupiah(plan) })}
        </span>
        {over ? (
          <span className="flex items-center gap-1 font-medium text-destructive">
            <AlertTriangle aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            {t('finance.home.over', { amount: formatRupiah(-remaining) })}
          </span>
        ) : daily !== null ? (
          <span>{t('finance.home.perDay', { amount: formatRupiah(daily) })}</span>
        ) : null}
      </span>
    </span>
  );
}

/** "Kenapa jatah Makan segini?" (09 §1.4): rincian sisa pos ini sendiri. */
function Breakdown({
  name,
  balance,
  hasChildren,
}: {
  name: string;
  balance: PocketBalance;
  hasChildren: boolean;
}) {
  const { t } = useTranslation();
  const lines: [string, number][] = [
    [t('finance.why.allocated'), balance.allocated],
    [t('finance.why.carried'), balance.carried],
    [t('finance.why.transferIn'), balance.transferIn],
    [t('finance.why.transferOut'), -balance.transferOut],
    [t('finance.why.spent'), -balance.spent],
  ];
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs font-medium text-primary underline-offset-4 hover:underline">
        {t(hasChildren ? 'finance.why.titleOwn' : 'finance.why.title', { name })}
      </summary>
      <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-xs">
        {lines
          .filter(([, v]) => v !== 0)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right tabular-nums">{formatRupiah(value)}</dd>
            </div>
          ))}
        <dt className="font-medium">{t('finance.why.remaining')}</dt>
        <dd className="text-right font-medium tabular-nums">{formatRupiah(balance.own)}</dd>
      </dl>
    </details>
  );
}
