import { addDays, type FinanceIncomeRow } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { existingSalary, previewIncome, recordIncome } from '../lib/actions';
import { formatDay, formatRupiah, parseRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';

/** Catat pemasukan + pratinjau pembagiannya sebelum disimpan (12 §5 Pemasukan). */
export function IncomeForm({
  state,
  initialKind,
}: {
  state: FinanceState;
  initialKind: FinanceIncomeRow['kind'];
}) {
  const { t, i18n } = useTranslation();
  const repo = useRepository('finance_incomes');
  const [kind, setKind] = useState<FinanceIncomeRow['kind']>(initialKind);
  const [amount, setAmount] = useState<number | null>(
    initialKind === 'salary' ? state.settings.salaryAmount : null,
  );
  const [day, setDay] = useState(state.today);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  let preview: ReturnType<typeof previewIncome> | null = null;
  let rulesInvalid = false;
  // Tanggal wajar: sampai 1 tahun ke belakang dan 31 hari ke depan (salah ketik tahun ditolak).
  const dayValid =
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    day >= addDays(state.today, -366) &&
    day <= addDays(state.today, 31);
  if (amount !== null && amount > 0 && dayValid) {
    try {
      preview = previewIncome({
        amount,
        receivedOn: day,
        kind,
        payday: state.payday,
        pockets: state.rows.pockets,
        incomes: state.rows.incomes,
      });
    } catch {
      rulesInvalid = true;
    }
  }
  const nameOf = (id: string) => state.rows.pockets.find((p) => p.id === id)?.name ?? '—';
  const salaryExists =
    kind === 'salary' &&
    preview !== null &&
    existingSalary(state.rows.incomes, preview.periodStart) !== undefined;
  const salaryPeriod = preview ? formatDay(preview.periodStart, i18n.language) : '';

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (amount === null || amount <= 0) {
      setError(t('finance.income.amountError'));
      return;
    }
    if (!dayValid) return;
    if (!repo || !preview) return;
    await recordIncome(repo, {
      amount,
      receivedOn: day,
      kind,
      note: note.trim() === '' ? null : note.trim().slice(0, 200),
      payday: state.payday,
      pockets: state.rows.pockets,
      incomes: state.rows.incomes,
    });
    setSaved(true);
    setAmount(null);
    setNote('');
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4" noValidate>
      {state.settings.incomeType === 'fixed' ? (
        <ChoiceGroup
          name="income-kind"
          legend={t('finance.income.kind')}
          value={kind}
          onChange={(v) => {
            setKind(v);
            setSaved(false);
          }}
          options={[
            { value: 'salary', labelKey: 'finance.income.salary' },
            { value: 'other', labelKey: 'finance.income.other' },
          ]}
        />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('finance.income.amount')}
          inputMode="numeric"
          placeholder="Rp0"
          value={amount === null ? '' : formatRupiah(amount)}
          error={error}
          onChange={(e) => {
            setAmount(parseRupiah(e.target.value));
            setError(null);
            setSaved(false);
          }}
        />
        <TextField
          label={t('finance.income.date')}
          type="date"
          value={day}
          error={dayValid ? null : t('finance.income.dateError')}
          onChange={(e) => setDay(e.target.value)}
        />
      </div>
      <TextField
        label={t('finance.income.note')}
        hint={t('finance.optional')}
        maxLength={200}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {rulesInvalid ? (
        <p role="alert" className="text-sm text-destructive">
          {t('finance.income.rulesInvalid')}{' '}
          <Link to="/finance/rules" className="font-medium underline underline-offset-4">
            {t('finance.nav.rules')}
          </Link>
        </p>
      ) : null}
      {preview ? (
        <section
          aria-label={t('finance.income.previewTitle')}
          className="rounded-lg bg-secondary p-3 text-sm"
        >
          <p className="font-medium">{t('finance.income.previewTitle')}</p>
          <ul className="mt-2 grid gap-1">
            {Object.entries(preview.allocation)
              .filter(([id]) => state.rows.pockets.find((p) => p.id === id)?.parent_id === null)
              .map(([id, value]) => (
                <li key={id} className="flex justify-between gap-3">
                  <span>{nameOf(id)}</span>
                  <span className="tabular-nums">{formatRupiah(value)}</span>
                </li>
              ))}
            {preview.unallocated > 0 ? (
              <li className="flex justify-between gap-3 text-muted-foreground">
                <span>{t('finance.income.unallocated')}</span>
                <span className="tabular-nums">{formatRupiah(preview.unallocated)}</span>
              </li>
            ) : null}
          </ul>
          {Object.entries(preview.shortfall).map(([id, value]) => (
            <p key={id} className="mt-2 text-xs font-medium text-destructive">
              {t('finance.income.short', { name: nameOf(id), amount: formatRupiah(value) })}
            </p>
          ))}
          {kind === 'salary' ? (
            <p className="mt-2 text-xs">
              {t(salaryExists ? 'finance.income.replaceSalary' : 'finance.income.salaryFor', {
                period: salaryPeriod,
              })}
            </p>
          ) : null}
        </section>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm font-medium text-success">
          {t('finance.income.saved')}
        </p>
      ) : null}
      <Button type="submit" className="self-start" disabled={rulesInvalid}>
        {t('finance.income.save')}
      </Button>
    </form>
  );
}
