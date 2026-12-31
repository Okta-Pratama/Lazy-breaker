import type { FinanceTransferRow, HistoryEntry } from '@lazy-breaker/core';
import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { entryText } from '../lib/entry-text';
import type { FinanceState } from '../lib/use-finance';

const TITLE = `line-clamp-3 text-left wrap-break-word ${ROW_LINK_CLASS}`;

/** Baris Riwayat: apa, dari pos mana, dan nominalnya. Mengetuknya membuka untuk diubah. */
export function HistoryRows({
  state,
  entries,
  back,
  when,
  onMove,
}: {
  state: FinanceState;
  entries: readonly HistoryEntry[];
  back: BackState;
  /** Keterangan waktu; kosong bila daftarnya sudah dikelompokkan per hari. */
  when?: (entry: HistoryEntry) => string;
  onMove: (row: FinanceTransferRow) => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <ul className="divide-y">
      {entries.map((entry) => {
        const { title, about, amount } = entryText(entry, state, t, i18n.language);
        const label = t('finance.history.edit', { name: title, amount });
        const note = [about, when?.(entry)].filter(Boolean).join(', ');
        return (
          <li
            key={entry.row.id}
            className="relative flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-3"
          >
            <span className="flex min-w-0 flex-[1_1_8rem] flex-col items-start">
              {entry.kind === 'move' ? (
                <button
                  type="button"
                  aria-label={label}
                  className={TITLE}
                  onClick={() => onMove(entry.row)}
                >
                  {title}
                </button>
              ) : (
                <Link
                  to={`/finance/${entry.kind === 'in' ? 'income' : 'expense'}/${entry.row.id}`}
                  state={back}
                  aria-label={label}
                  className={TITLE}
                >
                  {title}
                </Link>
              )}
              {note ? <span className="text-sm text-muted-foreground">{note}</span> : null}
            </span>
            <span className={cn('tabular-nums', entry.kind === 'in' && 'font-medium text-sky')}>
              {amount}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
