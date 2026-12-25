import {
  addDays,
  previewExpense,
  toLocalDay,
  zonedDateTimeToInstant,
  type FinanceExpenseRow,
} from '@lazy-breaker/core';
import { Button, cn, ConfirmDialog, TextField } from '@lazy-breaker/ui';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { useUndoable } from '@/shared/use-undoable';
import { formatRupiah, parseRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';
import { Keypad } from './Keypad';

/**
 * Nominal → pilih pos → Simpan (12 §5). Pratinjau "sisa setelah ini, ±Rp…/hari" atau peringatan
 * lewat batas sebelum disimpan.
 */
export function ExpenseForm({
  state,
  expense,
  initialPocket,
  backTo,
}: {
  state: FinanceState;
  expense: FinanceExpenseRow | undefined;
  initialPocket: string | null;
  backTo: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const repo = useRepository('finance_expenses');
  const undoable = useUndoable();
  const oldDay = expense ? toLocalDay(expense.spent_at, state.timeZone) : null;
  const [amount, setAmount] = useState(expense?.amount ?? 0);
  const [picked, setPicked] = useState<string | null>(expense?.pocket_id ?? initialPocket);
  const [day, setDay] = useState(oldDay ?? state.today);
  const [note, setNote] = useState(expense?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Pengeluaran masuk ke pos tanpa sub-pos aktif. Pos lama milik catatan yang diubah tetap
  // ditawarkan walau sudah diarsipkan.
  const leaves = state.rows.pockets.filter(
    (p) =>
      p.id === expense?.pocket_id ||
      (state.activePockets.some((a) => a.id === p.id) &&
        !state.activePockets.some((c) => c.parent_id === p.id)),
  );
  const order = new Map(state.activePockets.map((p, i) => [p.id, i] as const));
  leaves.sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
  const pocketId = picked !== null && leaves.some((p) => p.id === picked) ? picked : null;
  // Ringkasan sisa memakai periode berjalan, jadi hanya berlaku untuk tanggal di dalamnya.
  const inPeriod = (d: string | null) =>
    d !== null && d >= state.period.start && d <= state.period.end;
  const ownOf = (id: string) =>
    (state.balances.pockets[id]?.own ?? 0) +
    (expense?.pocket_id === id && inPeriod(oldDay) ? expense.amount : 0);
  // Batas bawah melonggar ke tanggal aslinya, supaya catatan lama tetap bisa diperbaiki.
  const limit = addDays(state.today, -366);
  const earliest = oldDay !== null && oldDay < limit ? oldDay : limit;
  const latest = oldDay !== null && oldDay > state.today ? oldDay : state.today;
  const dayValid = /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= earliest && day <= latest;
  const preview =
    pocketId && amount > 0 && inPeriod(day)
      ? previewExpense(ownOf(pocketId), amount, state.daysLeft, state.settings.dailyRoundTo)
      : null;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (amount <= 0) {
      setError(t('finance.expense.amountError'));
      return;
    }
    if (!pocketId) {
      setError(t('finance.expense.pocketError'));
      return;
    }
    if (!dayValid || !repo) return;
    setBusy(true);
    try {
      const values = {
        pocket_id: pocketId,
        amount,
        note: note.trim() === '' ? null : note.trim().slice(0, 200),
        // Jam aslinya dipertahankan; tanggal lain dicatat tengah hari supaya tidak bergeser hari.
        spent_at:
          expense && day === oldDay
            ? expense.spent_at
            : day === state.today
              ? new Date().toISOString()
              : zonedDateTimeToInstant(day, '12:00', state.timeZone).toISOString(),
      };
      if (expense) await repo.update(expense.id, values);
      else await repo.create(values);
      void navigate(backTo, { replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={(e) => void submit(e)} className="flex max-w-2xl flex-col gap-4" noValidate>
        <div>
          <label htmlFor="expense-amount" className="text-sm font-medium">
            {t('finance.expense.amount')}
          </label>
          <input
            id="expense-amount"
            inputMode="numeric"
            autoComplete="off"
            value={amount === 0 ? '' : formatRupiah(amount)}
            placeholder="Rp0"
            onChange={(e) => {
              setAmount(parseRupiah(e.target.value) ?? 0);
              setError(null);
            }}
            className="mt-1.5 h-14 w-full rounded-md border border-input bg-card px-3 text-right text-2xl font-semibold tabular-nums outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15"
          />
        </div>
        <Keypad
          value={amount}
          onChange={(v) => {
            setAmount(v);
            setError(null);
          }}
        />

        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t('finance.expense.pocket')}</legend>
          <div className="flex flex-wrap gap-2">
            {leaves.map((pocket) => {
              const own = ownOf(pocket.id);
              const selected = pocket.id === pocketId;
              return (
                <label
                  key={pocket.id}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input bg-card px-4 py-1.5 text-sm transition-colors duration-200 outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                    selected && 'border-primary bg-secondary',
                  )}
                >
                  <input
                    type="radio"
                    name="pocket"
                    value={pocket.id}
                    checked={selected}
                    onChange={() => {
                      setPicked(pocket.id);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  <span className="font-medium">{pocket.name}</span>
                  <span
                    className={cn(
                      'tabular-nums text-muted-foreground',
                      own < 0 && 'text-destructive',
                    )}
                  >
                    {formatRupiah(own)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t('finance.expense.note')}
            hint={t('finance.optional')}
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <TextField
            label={t('finance.expense.date')}
            type="date"
            min={earliest}
            max={latest}
            value={day}
            error={dayValid ? null : t('finance.expense.dateError')}
            onChange={(e) => setDay(e.target.value)}
          />
        </div>

        {preview ? (
          <p
            role="status"
            className={cn(
              'flex items-start gap-2 rounded-lg border bg-card p-4 text-sm',
              preview.over ? 'border-destructive text-destructive' : 'bg-secondary',
            )}
          >
            {preview.over ? (
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
              />
            ) : null}
            {preview.over
              ? t('finance.expense.previewOver', { amount: formatRupiah(-preview.after) })
              : t('finance.expense.preview', {
                  after: formatRupiah(preview.after),
                  perDay: formatRupiah(preview.perDay),
                  count: state.daysLeft,
                })}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} size="lg">
          {t(expense ? 'finance.expense.saveEdit' : 'finance.expense.save')}
        </Button>
        {expense ? (
          <Button type="button" variant="ghost" onClick={() => setRemoving(true)}>
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('finance.expense.delete')}
          </Button>
        ) : null}
      </form>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('finance.expense.deleteTitle')}
        description={t('finance.expense.deleteDescription')}
        confirmLabel={t('finance.expense.delete')}
        cancelLabel={t('finance.cancel')}
        destructive
        onConfirm={() => {
          setRemoving(false);
          if (!expense || !repo) return;
          void undoable(t('finance.expense.entry'), ['finance_expenses'], () =>
            repo.softDelete(expense.id),
          ).then(() => navigate(backTo, { replace: true }));
        }}
      />
    </>
  );
}
