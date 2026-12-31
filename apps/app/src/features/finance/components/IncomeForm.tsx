import { addDays, periodOf, salaryPeriodStart, type FinanceIncomeRow } from '@lazy-breaker/core';
import { Button, ConfirmDialog } from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { IncomePicture } from '@/shared/pictures/IncomePicture';
import { DateRow, TextRow } from '@/shared/SettingRows';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { existingSalary, previewIncome, saveIncome, type IncomeInput } from '../lib/actions';
import { formatPeriod, formatRupiah } from '../lib/format';
import { pocketName } from '../lib/pockets';
import type { FinanceState } from '../lib/use-finance';
import { AmountHead } from './AmountHead';
import { Keypad } from './Keypad';

type Field = 'amount' | 'date';
type Kind = FinanceIncomeRow['kind'];

/** Catat atau ubah uang masuk; pembagiannya terlihat sebelum disimpan (12 §5). */
export function IncomeForm({
  state,
  income,
  initialKind,
  backTo,
}: {
  state: FinanceState;
  income: FinanceIncomeRow | undefined;
  initialKind: Kind;
  backTo: string;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const repo = useRepository('finance_incomes');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const [kind, setKind] = useState<Kind>(income?.kind ?? initialKind);
  const [amount, setAmount] = useState(
    income?.amount ?? (initialKind === 'salary' ? (state.settings.salaryAmount ?? 0) : 0),
  );
  const [day, setDay] = useState(income?.received_on ?? state.today);
  const [note, setNote] = useState(income?.note ?? '');
  const [pickedPeriod, setPickedPeriod] = useState<string | null>(income?.period_start ?? null);
  const [errors, setErrors] = useState<Field[]>([]);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const form = useFocusError(errors);

  // Tanggal wajar: sampai 1 tahun ke belakang dan 31 hari ke depan (salah ketik tahun ditolak).
  const dayValid =
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    (day === income?.received_on ||
      (day >= addDays(state.today, -366) && day <= addDays(state.today, 31)));

  // Gaji yang cair beberapa hari sebelum gajian bisa untuk bulan ini atau bulan depan.
  const own = dayValid ? periodOf(day, state.payday) : null;
  const early =
    kind === 'salary' && own !== null && salaryPeriodStart(day, state.payday) !== own.start;
  const choices = early ? [own, periodOf(own.next, state.payday)] : [];
  const salaryOf = (start: string) => {
    const row = existingSalary(state.rows.incomes, start);
    return row && row.id !== income?.id ? row : undefined;
  };
  const periodStart = early
    ? choices.some((p) => p.start === pickedPeriod)
      ? (pickedPeriod ?? own.start)
      : // Gaji bulan ini belum tercatat: kemungkinan besar inilah gajinya.
        salaryOf(own.start)
        ? own.next
        : own.start
    : own?.start;

  const input: IncomeInput | null =
    amount > 0 && periodStart !== undefined
      ? {
          amount,
          receivedOn: day,
          kind,
          payday: state.payday,
          pockets: state.rows.pockets,
          incomes: state.rows.incomes,
          periodStart,
          existing: income,
        }
      : null;
  let preview: ReturnType<typeof previewIncome> | null = null;
  let rulesInvalid = false;
  if (input) {
    try {
      preview = previewIncome(input);
    } catch {
      rulesInvalid = true;
    }
  }
  const replaced = kind === 'salary' && preview ? salaryOf(preview.periodStart) : undefined;
  const isTop = (id: string) => !state.rows.pockets.some((p) => p.id === id && p.parent_id);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const found: Field[] = [
      ...(amount > 0 ? [] : (['amount'] as const)),
      ...(dayValid ? [] : (['date'] as const)),
    ];
    setErrors(found);
    if (found.length > 0 || !repo || !input || !preview) return;
    setBusy(true);
    const later = preview.periodStart > state.period.start;
    try {
      await undoable(
        income
          ? t('finance.changed')
          : t(later ? 'finance.income.savedLater' : 'finance.income.saved', {
              amount: formatRupiah(amount),
              period: formatPeriod(periodOf(preview.periodStart, state.payday), i18n.language),
            }),
        ['finance_incomes'],
        () =>
          saveIncome(repo, {
            ...input,
            note: note.trim() === '' ? null : note.trim().slice(0, 200),
          }),
      );
      void navigate(backTo, { replace: true });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setRemoving(false);
    if (!income || !repo) return;
    const name =
      income.note ?? `${t(`finance.income.${income.kind}`)} ${formatRupiah(income.amount)}`;
    await undoableDelete(name, ['finance_incomes'], () => repo.softDelete(income.id));
    void navigate(backTo, { replace: true });
  };

  return (
    <>
      <form ref={form} onSubmit={(e) => void submit(e)} className={SAVE_FORM_CLASS} noValidate>
        <div className="flex max-w-2xl min-w-0 flex-col gap-6">
          <AmountHead
            title={t(income ? 'finance.income.editTitle' : 'finance.income.title')}
            picture={<IncomePicture />}
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setErrors([]);
            }}
            error={errors.includes('amount') ? t('finance.amountError') : null}
          />
          {state.settings.incomeType === 'fixed' || income?.kind === 'salary' ? (
            <ChoiceGroup
              name="income-kind"
              legend={t('finance.income.kind')}
              value={kind}
              onChange={setKind}
              className="*:flex-1 *:justify-center"
              options={[
                { value: 'salary', labelKey: 'finance.income.salary' },
                { value: 'other', labelKey: 'finance.income.otherKind' },
              ]}
            />
          ) : null}
          <ul className="-mt-2 divide-y border-b">
            <TextRow
              label={t('finance.note')}
              placeholder={t('finance.income.notePlaceholder')}
              maxLength={200}
              value={note}
              onChange={setNote}
            />
            <DateRow
              label={t('finance.income.date')}
              value={day}
              error={dayValid ? null : t('finance.income.dateError')}
              onChange={setDay}
            />
          </ul>
          <Keypad
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setErrors([]);
            }}
          />
          {choices.length > 0 && periodStart ? (
            <ChoiceGroup
              name="income-period"
              legend={t('finance.income.for')}
              value={periodStart}
              onChange={setPickedPeriod}
              className="*:flex-1 *:justify-center"
              options={choices.map((p) => ({
                value: p.start,
                label: formatPeriod(p, i18n.language),
              }))}
            />
          ) : null}
          {rulesInvalid ? (
            <p role="alert" className="text-sm text-destructive">
              {t('finance.income.rulesInvalid')}{' '}
              <Link to="/finance/rules" className="font-medium underline underline-offset-4">
                {t('finance.rules.title')}
              </Link>
            </p>
          ) : null}
          {preview ? (
            <section aria-labelledby="income-shares">
              <h2 id="income-shares" className="mb-1 font-semibold">
                {t('finance.income.dividedInto')}
              </h2>
              <ul className="divide-y text-[0.9375rem]">
                {Object.entries(preview.allocation)
                  .filter(([id]) => isTop(id))
                  .sort(
                    ([a], [b]) =>
                      state.activePockets.findIndex((p) => p.id === a) -
                      state.activePockets.findIndex((p) => p.id === b),
                  )
                  .map(([id, value]) => (
                    <li key={id} className="flex justify-between gap-4 py-2.5">
                      <span className="min-w-0 wrap-break-word">{pocketName(state.rows, id)}</span>
                      <span className="tabular-nums">{formatRupiah(value)}</span>
                    </li>
                  ))}
                {preview.unallocated > 0 ? (
                  <li className="flex justify-between gap-4 py-2.5 text-muted-foreground">
                    <span>{t('finance.home.general')}</span>
                    <span className="tabular-nums">{formatRupiah(preview.unallocated)}</span>
                  </li>
                ) : null}
              </ul>
              {Object.entries(preview.shortfall).map(([id, value]) => (
                <p key={id} className="mt-2 text-sm text-destructive">
                  {t('finance.income.short', {
                    name: pocketName(state.rows, id),
                    amount: formatRupiah(value),
                  })}
                </p>
              ))}
            </section>
          ) : null}
        </div>
        <SaveBar>
          {early && preview && !replaced ? (
            <p role="status" className="w-full text-sm text-muted-foreground">
              {t('finance.income.countsFor', {
                period: formatPeriod(periodOf(preview.periodStart, state.payday), i18n.language),
              })}
            </p>
          ) : null}
          {replaced && preview ? (
            <p role="status" className="w-full text-sm text-muted-foreground">
              {t('finance.income.replaceSalary', {
                period: formatPeriod(periodOf(preview.periodStart, state.payday), i18n.language),
                amount: formatRupiah(replaced.amount),
              })}
            </p>
          ) : null}
          {income ? (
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
          <Button type="submit" size="lg" className="lg:flex-1" disabled={busy || rulesInvalid}>
            {t('finance.save')}
          </Button>
        </SaveBar>
      </form>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('finance.income.deleteTitle')}
        description={t('finance.income.deleteDescription')}
        confirmLabel={t('finance.delete')}
        cancelLabel={t('finance.cancel')}
        destructive
        onConfirm={() => void remove()}
      />
    </>
  );
}
