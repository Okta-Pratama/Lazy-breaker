import { useUndoable } from '@/shared/use-undoable';
import { Button, ConfirmDialog } from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { formatDay, formatRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';

/** Pemasukan periode ini beserta hasil pembagiannya (disimpan saat dicatat). */
export function IncomeList({ state }: { state: FinanceState }) {
  const { t, i18n } = useTranslation();
  const repo = useRepository('finance_incomes');
  const [removing, setRemoving] = useState<string | null>(null);
  const undoable = useUndoable();
  const incomes = state.rows.incomes
    .filter((i) => i.deleted_at === null && i.period_start === state.period.start)
    .sort((a, b) => b.received_on.localeCompare(a.received_on));
  const nameOf = (id: string) => state.rows.pockets.find((p) => p.id === id)?.name ?? '—';
  const isTop = (id: string) => state.rows.pockets.find((p) => p.id === id)?.parent_id === null;

  if (incomes.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">{t('finance.income.empty')}</p>;
  }
  return (
    <>
      <ul className="mt-2 flex flex-col gap-2">
        {incomes.map((income) => (
          <li key={income.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium tabular-nums">{formatRupiah(income.amount)}</p>
                <p className="text-xs text-muted-foreground">
                  {[
                    state.settings.incomeType === 'fixed'
                      ? t(`finance.income.${income.kind}`)
                      : null,
                    formatDay(income.received_on, i18n.language),
                    income.note,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('finance.income.delete', { amount: formatRupiah(income.amount) })}
                onClick={() => setRemoving(income.id)}
              >
                <Trash2 aria-hidden="true" strokeWidth={1.75} />
              </Button>
            </div>
            <ul className="mt-2 grid gap-0.5 text-xs text-muted-foreground sm:grid-cols-2">
              {Object.entries(income.allocation)
                .filter(([id]) => isTop(id))
                .map(([id, value]) => (
                  <li key={id} className="flex justify-between gap-3">
                    <span>{nameOf(id)}</span>
                    <span className="tabular-nums">{formatRupiah(value)}</span>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={t('finance.income.deleteTitle')}
        description={t('finance.income.deleteDescription')}
        confirmLabel={t('finance.income.deleteConfirm')}
        cancelLabel={t('finance.cancel')}
        destructive
        onConfirm={() => {
          if (removing && repo)
            void undoable(t('finance.income.entry'), ['finance_incomes'], () =>
              repo.softDelete(removing),
            );
          setRemoving(null);
        }}
      />
    </>
  );
}
