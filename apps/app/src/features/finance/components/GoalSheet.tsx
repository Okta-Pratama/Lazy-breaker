import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  Switch,
  TextField,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { PiggyPicture } from '@/shared/pictures/PiggyPicture';
import { deleteGoal } from '../lib/actions';
import { formatRupiah, parseRupiah } from '../lib/format';
import type { FinanceGoal, FinanceState } from '../lib/use-finance';

/** Target yang dibuka: `new` untuk membuat baru, `null` = tertutup. */
export type GoalChoice = FinanceGoal | 'new' | null;

/** Buat atau ubah satu target tabungan. */
export function GoalSheet({
  state,
  choice,
  onClose,
}: {
  state: FinanceState;
  choice: GoalChoice;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(choice);
  if (choice !== null && choice !== shown) setShown(choice);
  return (
    <Sheet open={choice !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent>
        {shown ? (
          <GoalForm
            state={state}
            existing={shown === 'new' ? undefined : shown}
            onClose={onClose}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function GoalForm({
  state,
  existing,
  onClose,
}: {
  state: FinanceState;
  existing: FinanceGoal | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const goals = useRepository('finance_goals');
  const transfers = useRepository('finance_transfers');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const goal = existing?.goal;
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState<number | null>(goal?.target_amount ?? null);
  const [due, setDue] = useState(goal?.due_date ?? '');
  const [done, setDone] = useState(goal?.is_done ?? false);
  const [showErrors, setShowErrors] = useState(false);
  const [removing, setRemoving] = useState(false);
  const cleanName = name.trim();
  const valid = cleanName !== '' && target !== null && target > 0;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (!valid || !goals) return;
    const values = {
      name: cleanName.slice(0, 60),
      target_amount: target,
      due_date: due === '' ? null : due,
      is_done: done,
    };
    await undoable(t('undo.saved', { name: values.name }), ['finance_goals'], async () => {
      if (goal) await goals.update(goal.id, values);
      else await goals.create(values);
    });
    onClose();
  };

  const remove = async () => {
    setRemoving(false);
    if (!goal || !goals || !transfers) return;
    await undoableDelete(goal.name, ['finance_goals', 'finance_transfers'], () =>
      deleteGoal({ goals, transfers }, goal, state.rows.transfers),
    );
    onClose();
  };

  return (
    <form className="contents" onSubmit={(e) => void submit(e)} noValidate>
      <SheetHeader picture={<PiggyPicture />} closeLabel={t('common.close')}>
        {t(goal ? 'finance.goals.editTitle' : 'finance.goals.add')}
      </SheetHeader>
      <SheetDescription className="sr-only">{t('finance.goals.description')}</SheetDescription>
      <TextField
        label={t('finance.goals.name')}
        placeholder={t('finance.goals.namePlaceholder')}
        maxLength={60}
        value={name}
        error={showErrors && cleanName === '' ? t('finance.goals.nameError') : null}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="flex flex-wrap gap-4">
        <TextField
          className="min-w-0 flex-[1_1_10rem]"
          label={t('finance.goals.target')}
          inputMode="numeric"
          placeholder="Rp12.000.000"
          value={target === null ? '' : formatRupiah(target)}
          error={showErrors && !(target !== null && target > 0) ? t('finance.amountError') : null}
          onChange={(e) => setTarget(parseRupiah(e.target.value))}
        />
        <TextField
          className="min-w-0 flex-[1_1_10rem]"
          label={t('finance.goals.due')}
          hint={t('finance.optional')}
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
        />
      </div>
      {goal ? (
        <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
          <span>
            <span className="block font-medium">{t('finance.goals.done')}</span>
            <span className="mt-1 block text-muted-foreground">{t('finance.goals.doneHint')}</span>
          </span>
          <Switch aria-label={t('finance.goals.done')} checked={done} onCheckedChange={setDone} />
        </label>
      ) : null}
      <SheetActions
        danger={
          goal ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              onClick={() => setRemoving(true)}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('finance.delete')}
            </Button>
          ) : null
        }
      >
        <Button type="button" variant="outline" onClick={onClose}>
          {t('finance.cancel')}
        </Button>
        <Button type="submit">{t('finance.save')}</Button>
      </SheetActions>
      {existing ? (
        <ConfirmDialog
          open={removing}
          onOpenChange={setRemoving}
          title={t('finance.goals.deleteTitle', { name: existing.goal.name })}
          description={returnsText(existing, state, t)}
          confirmLabel={t('finance.delete')}
          cancelLabel={t('finance.cancel')}
          destructive
          onConfirm={() => void remove()}
        />
      ) : null}
    </form>
  );
}

/** Ke mana uangnya pergi bila target ini dihapus; dikatakan sebelum dihapus, bukan sesudahnya. */
function returnsText(
  { goal, saved }: FinanceGoal,
  state: FinanceState,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (saved <= 0) return t('finance.goals.deleteEmpty');
  if (goal.is_done) return t('finance.goals.deleteDone');
  const given = [
    ...state.rows.transfers.filter((x) => x.deleted_at === null && x.kind === 'manual'),
    ...state.timeline.rollovers,
  ].filter((x) => x.to_goal_id === goal.id);
  const names = new Set(
    given.map(
      (x) =>
        state.activePockets.find((p) => p.id === x.from_pocket_id)?.name ??
        t('finance.home.general'),
    ),
  );
  return t('finance.goals.deleteReturns', {
    amount: formatRupiah(saved),
    names: [...names].join(', '),
  });
}
