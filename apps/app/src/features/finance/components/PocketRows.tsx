import type { FinancePocketRow } from '@lazy-breaker/core';
import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Gauge } from '@/shared/Ruler';
import { formatPercent, formatRupiah } from '../lib/format';
import { pocketTotals } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';

/** Pos dan sisanya (12 §5). Sub-pos selalu terlihat, supaya yang lewat batas tidak tersembunyi. */
export function PocketRows({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const { general } = state.balances;
  return (
    <ul className="divide-y border-t">
      {tops(state).map((pocket) => (
        <PocketRow key={pocket.id} pocket={pocket} state={state} />
      ))}
      {general === 0 ? null : (
        <li className="flex flex-wrap justify-between gap-x-4 py-3 text-sm">
          <span>{t('finance.home.general')}</span>
          <Amount value={general} />
        </li>
      )}
    </ul>
  );
}

const tops = (state: FinanceState) => state.activePockets.filter((p) => p.parent_id === null);

function PocketRow({ pocket, state }: { pocket: FinancePocketRow; state: FinanceState }) {
  const { t } = useTranslation();
  const { children, plan, spent, remaining } = pocketTotals(state, pocket);
  const note =
    pocket.id === state.buffer?.id && spent === 0
      ? t('finance.buffer.note')
      : pocket.due_day === null
        ? null
        : t('finance.home.dueDay', { day: pocket.due_day });
  return (
    <li className={cn('py-1', children.length > 0 && 'pb-3')}>
      <Gauge
        label={<PocketLink pocket={pocket} />}
        text={t(remaining < 0 ? 'finance.home.over' : 'finance.home.left', {
          amount: formatRupiah(Math.abs(remaining)),
        })}
        value={spent}
        limit={plan}
        over={remaining < 0}
      >
        {note}
      </Gauge>
      {children.length > 0 ? (
        <ul className="text-sm">
          {children.map((child) => (
            <li
              key={child.id}
              className="relative flex min-h-11 flex-wrap items-center justify-between gap-x-4 lg:min-h-9"
            >
              <span className="min-w-0 flex-[1_1_7rem] wrap-break-word text-muted-foreground">
                <PocketLink pocket={child} />
                {child.due_day === null
                  ? null
                  : `, ${t('finance.home.dueDay', { day: child.due_day })}`}
              </span>
              <Amount value={state.balances.pockets[child.id]?.total ?? 0} />
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

const PocketLink = ({ pocket }: { pocket: FinancePocketRow }) => (
  <Link to={`?pocket=${pocket.id}`} preventScrollReset className={ROW_LINK_CLASS}>
    {pocket.name}
  </Link>
);

function Amount({ value }: { value: number }) {
  const { t } = useTranslation();
  return value < 0 ? (
    <span className="font-medium text-destructive tabular-nums">
      {t('finance.home.over', { amount: formatRupiah(-value) })}
    </span>
  ) : (
    <span className="text-muted-foreground tabular-nums">{formatRupiah(value)}</span>
  );
}

/** Sebelum ada uang masuk: pembagiannya, bukan sederet Rp0. */
export function SharesPreview({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const share = (p: FinancePocketRow) =>
    p.rule === 'percent'
      ? formatPercent(p.rule_value)
      : p.rule === 'fixed'
        ? formatRupiah(p.rule_value)
        : t('finance.rules.remainder');
  return (
    <ul className="divide-y border-t text-sm">
      {tops(state).map((pocket) => {
        const children = state.activePockets.filter((p) => p.parent_id === pocket.id);
        return (
          <li key={pocket.id} className="flex justify-between gap-4 py-3">
            <span className="min-w-0">
              <span className="block font-medium wrap-break-word">{pocket.name}</span>
              {children.length > 0 ? (
                <span className="mt-1 block text-muted-foreground">
                  {children.map((c) => c.name).join(', ')}
                </span>
              ) : null}
            </span>
            <span className="tabular-nums">{share(pocket)}</span>
          </li>
        );
      })}
    </ul>
  );
}
