import {
  addDays,
  previewExpense,
  toLocalDay,
  zonedDateTimeToInstant,
  type FinanceExpenseRow,
} from '@lazy-breaker/core';
import { Button, cn, ConfirmDialog } from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { ReceiptPicture } from '@/shared/pictures/ReceiptPicture';
import { DateRow, TextRow } from '@/shared/SettingRows';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { formatRupiah } from '../lib/format';
import { pocketName, spendOptions } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';
import { AmountHead } from './AmountHead';
import { Keypad } from './Keypad';
import { PocketPicker } from './PocketPicker';

type Field = 'amount' | 'pocket' | 'date';

/** Nominal, pilih pos, Simpan (12 §5). Akibatnya pada pos itu terlihat sebelum disimpan. */
export function ExpenseForm({
  state,
  expense,
  initialPocket,
  initialAmount,
  backTo,
}: {
  state: FinanceState;
  expense: FinanceExpenseRow | undefined;
  initialPocket: string | null;
  initialAmount: number;
  backTo: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const repo = useRepository('finance_expenses');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const oldDay = expense ? toLocalDay(expense.spent_at, state.timeZone) : null;
  const [amount, setAmount] = useState(expense?.amount ?? initialAmount);
  const [picked, setPicked] = useState<string | null>(expense?.pocket_id ?? initialPocket);
  const [day, setDay] = useState(oldDay ?? state.today);
  const [note, setNote] = useState(expense?.note ?? '');
  const [errors, setErrors] = useState<Field[]>([]);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const form = useFocusError(errors);

  // Sisa pos memakai periode berjalan, jadi akibatnya hanya bisa ditunjukkan untuk tanggal di sana.
  const inPeriod = (d: string | null) =>
    d !== null && d >= state.period.start && d <= state.period.end;
  // Yang sedang diubah dikembalikan dulu ke posnya, supaya tidak terhitung dua kali.
  const options = spendOptions(state, expense?.pocket_id).map((o) =>
    o.pocket.id === expense?.pocket_id && inPeriod(oldDay)
      ? { ...o, own: o.own + expense.amount }
      : o,
  );
  const chosen = options.find((o) => o.pocket.id === picked);
  // Batas bawah melonggar ke tanggal aslinya, supaya catatan lama tetap bisa diperbaiki.
  const limit = addDays(state.today, -366);
  const earliest = oldDay !== null && oldDay < limit ? oldDay : limit;
  const latest = oldDay !== null && oldDay > state.today ? oldDay : state.today;
  const dayValid = /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= earliest && day <= latest;
  const preview =
    chosen && amount > 0 && inPeriod(day)
      ? previewExpense(chosen.own, amount, state.daysLeft, state.settings.dailyRoundTo)
      : null;
  const fixed = (field: Field) =>
    setErrors((list) => (list.includes(field) ? list.filter((f) => f !== field) : list));

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const found: Field[] = [
      ...(amount > 0 ? [] : (['amount'] as const)),
      ...(chosen ? [] : (['pocket'] as const)),
      ...(dayValid ? [] : (['date'] as const)),
    ];
    setErrors(found);
    if (found.length > 0 || !chosen || !repo) return;
    setBusy(true);
    const values = {
      pocket_id: chosen.pocket.id,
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
    try {
      await undoable(
        t(expense ? 'finance.changed' : 'finance.expense.saved', {
          amount: formatRupiah(amount),
          pocket: chosen.pocket.name,
        }),
        ['finance_expenses'],
        async () => {
          if (expense) await repo.update(expense.id, values);
          else await repo.create(values);
        },
      );
      void navigate(backTo, { replace: true });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setRemoving(false);
    if (!expense || !repo) return;
    const name =
      expense.note ??
      `${pocketName(state.rows, expense.pocket_id)} ${formatRupiah(expense.amount)}`;
    await undoableDelete(name, ['finance_expenses'], () => repo.softDelete(expense.id));
    void navigate(backTo, { replace: true });
  };

  return (
    <>
      <form ref={form} onSubmit={(e) => void submit(e)} className={SAVE_FORM_CLASS} noValidate>
        <div className="flex max-w-2xl min-w-0 flex-col gap-6">
          <AmountHead
            title={t(expense ? 'finance.expense.editTitle' : 'finance.expense.title')}
            picture={<ReceiptPicture />}
            value={amount}
            onChange={(v) => {
              setAmount(v);
              fixed('amount');
            }}
            error={errors.includes('amount') ? t('finance.amountError') : null}
          />
          <PocketPicker
            options={options}
            value={chosen?.pocket.id ?? null}
            onChange={(id) => {
              setPicked(id);
              fixed('pocket');
            }}
            error={errors.includes('pocket') ? t('finance.expense.pocketError') : null}
          />
          <ul className="-mt-2 divide-y border-b">
            <TextRow
              label={t('finance.note')}
              placeholder={t('finance.expense.notePlaceholder')}
              maxLength={200}
              value={note}
              onChange={setNote}
            />
            <DateRow
              label={t('finance.expense.date')}
              min={earliest}
              max={latest}
              value={day}
              error={dayValid && !errors.includes('date') ? null : t('finance.expense.dateError')}
              onChange={(value) => {
                setDay(value);
                fixed('date');
              }}
            />
          </ul>
          <Keypad
            value={amount}
            onChange={(v) => {
              setAmount(v);
              fixed('amount');
            }}
          />
        </div>
        <SaveBar>
          {preview && chosen ? (
            <p
              role="status"
              className={cn(
                'w-full text-sm',
                preview.over ? 'text-destructive' : 'text-muted-foreground',
              )}
            >
              {preview.over
                ? t('finance.expense.over', {
                    pocket: chosen.pocket.name,
                    amount: formatRupiah(-preview.after),
                  })
                : t(chosen.pocket.is_daily ? 'finance.expense.leftDaily' : 'finance.expense.left', {
                    pocket: chosen.pocket.name,
                    after: formatRupiah(preview.after),
                    perDay: formatRupiah(preview.perDay),
                  })}
            </p>
          ) : null}
          {expense ? (
            <Button
              type="button"
              size="lg"
              variant="ghost"
              className="px-4 text-destructive"
              onClick={() => setRemoving(true)}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('finance.delete')}
            </Button>
          ) : null}
          <Button type="submit" size="lg" className="lg:flex-1" disabled={busy}>
            {t('finance.save')}
          </Button>
        </SaveBar>
      </form>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('finance.expense.deleteTitle')}
        description={t('finance.expense.deleteDescription')}
        confirmLabel={t('finance.delete')}
        cancelLabel={t('finance.cancel')}
        destructive
        onConfirm={() => void remove()}
      />
    </>
  );
}
