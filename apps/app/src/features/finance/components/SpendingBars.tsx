import type { PocketSpending } from '@lazy-breaker/core';
import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import { pocketName } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';

/** "Uangku habis ke mana?": satu batang per pos, panjangnya dibanding pos yang terbanyak. */
export function SpendingBars({
  state,
  spending,
  noteOf,
  hrefOf,
  back,
  current = null,
}: {
  state: FinanceState;
  spending: readonly PocketSpending[];
  noteOf?: (row: PocketSpending) => ReactNode;
  hrefOf: (pocketId: string) => string;
  /** Halaman ini, supaya Kembali di tujuannya pulang ke sini. */
  back?: BackState | undefined;
  /** Pos yang sedang disaring. */
  current?: string | null;
}) {
  const most = Math.max(1, ...spending.map((s) => s.amount));
  return (
    <ul className="divide-y border-t text-sm">
      {spending.map((row) => (
        <li key={row.pocketId} className="relative py-3">
          <div className="flex flex-wrap justify-between gap-x-4">
            <Link
              to={hrefOf(row.pocketId)}
              state={back}
              preventScrollReset
              aria-current={row.pocketId === current ? 'true' : undefined}
              className={cn(
                'min-w-0 flex-[1_1_7rem] font-medium wrap-break-word',
                ROW_LINK_CLASS,
                row.pocketId === current && 'underline underline-offset-4',
              )}
            >
              {pocketName(state.rows, row.pocketId)}
            </Link>
            <span className="tabular-nums">{formatRupiah(row.amount)}</span>
          </div>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-xs bg-secondary">
            <div
              className="h-full min-w-0.5 rounded-xs bg-primary"
              style={{ width: `${(row.amount / most) * 100}%` }}
            />
          </div>
          {noteOf ? <div className="mt-2 text-muted-foreground">{noteOf(row)}</div> : null}
        </li>
      ))}
    </ul>
  );
}
