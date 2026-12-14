import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { formatRupiah, parseRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';
import { SelectField } from './Fields';

export function NewGoalForm() {
  const { t } = useTranslation();
  const repo = useRepository('finance_goals');
  const [name, setName] = useState('');
  const [target, setTarget] = useState<number | null>(null);
  const [due, setDue] = useState('');
  const [errors, setErrors] = useState<{ name?: string; target?: string }>({});

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const next = {
      name: name.trim() === '' ? t('finance.goals.nameError') : undefined,
      target: target === null || target <= 0 ? t('finance.goals.targetError') : undefined,
    };
    setErrors(next);
    if (next.name || next.target || !repo || target === null) return;
    await repo.create({
      name: name.trim().slice(0, 60),
      target_amount: target,
      due_date: due === '' ? null : due,
      is_done: false,
    });
    setName('');
    setTarget(null);
    setDue('');
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
      noValidate
    >
      <TextField
        label={t('finance.goals.name')}
        placeholder={t('finance.goals.namePlaceholder')}
        maxLength={60}
        value={name}
        error={errors.name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label={t('finance.goals.target')}
        inputMode="numeric"
        placeholder="Rp12.000.000"
        value={target === null ? '' : formatRupiah(target)}
        error={errors.target}
        onChange={(e) => setTarget(parseRupiah(e.target.value))}
      />
      <TextField
        label={t('finance.goals.due')}
        hint={t('finance.optional')}
        type="date"
        value={due}
        onChange={(e) => setDue(e.target.value)}
      />
      <Button type="submit">{t('finance.goals.add')}</Button>
    </form>
  );
}

/** Sisihkan uang dari sebuah pos ke target (transfer manual periode ini). */
export function SaveToGoalForm({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const repo = useRepository('finance_transfers');
  const goals = state.goals.filter((g) => !g.goal.is_done);
  const pockets = state.activePockets;
  const [pickedGoal, setGoalId] = useState('');
  const [pickedPocket, setPocketId] = useState('');
  // Pilihan diturunkan saat render: target yang selesai/dihapus atau pos yang diarsip tidak
  // tertinggal sebagai pilihan tersembunyi.
  const goalId = goals.some((g) => g.goal.id === pickedGoal)
    ? pickedGoal
    : (goals[0]?.goal.id ?? '');
  const pocketId = pockets.some((p) => p.id === pickedPocket)
    ? pickedPocket
    : (pockets[0]?.id ?? '');
  const [amount, setAmount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (goals.length === 0 || pockets.length === 0) return null;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (amount === null || amount <= 0) {
      setError(t('finance.goals.amountError'));
      return;
    }
    if (!repo || !goalId || !pocketId) return;
    await repo.create({
      from_pocket_id: pocketId,
      to_pocket_id: null,
      to_goal_id: goalId,
      amount,
      kind: 'manual',
      period_start: state.period.start,
      note: null,
    });
    setAmount(null);
    setSaved(true);
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
      noValidate
    >
      <SelectField label={t('finance.goals.goal')} value={goalId} onChange={setGoalId}>
        {goals.map(({ goal }) => (
          <option key={goal.id} value={goal.id}>
            {goal.name}
          </option>
        ))}
      </SelectField>
      <SelectField label={t('finance.goals.fromPocket')} value={pocketId} onChange={setPocketId}>
        {pockets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({formatRupiah(state.balances.pockets[p.id]?.own ?? 0)})
          </option>
        ))}
      </SelectField>
      <TextField
        label={t('finance.goals.amount')}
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
      <Button type="submit" variant="outline">
        {t('finance.goals.save')}
      </Button>
      {saved ? (
        <p role="status" className="text-sm font-medium text-success sm:col-span-4">
          {t('finance.saved')}
        </p>
      ) : null}
    </form>
  );
}
