import { goalPace } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { useUndoableAction } from '@/shared/use-undoable';
import type { FinanceGoal, FinanceState } from '../lib/use-finance';
import { GoalGauge } from './GoalGauge';
import type { MoveIntent } from './MoveSheet';

/** Satu target di halaman Target: kemajuannya, lalu Sisihkan atau Tandai tercapai. */
export function GoalItem({
  state,
  goal,
  onEdit,
  onMove,
}: {
  state: FinanceState;
  goal: FinanceGoal;
  onEdit: () => void;
  onMove: (intent: MoveIntent) => void;
}) {
  const { t } = useTranslation();
  const repo = useRepository('finance_goals');
  const undoable = useUndoableAction();
  const { id, name, target_amount, due_date } = goal.goal;
  const pace = goalPace({
    target: target_amount,
    saved: goal.saved,
    today: state.today,
    dueDate: due_date,
  });
  return (
    <li className="py-2 lg:border-b">
      <GoalGauge goal={goal} today={state.today} label={name}>
        <div className="mt-3 flex flex-wrap gap-2">
          {pace.left === 0 ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void undoable(t('undo.completed', { name }), ['finance_goals'], async () => {
                  await repo?.update(id, { is_done: true });
                })
              }
            >
              {t('finance.goals.markDone')}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              aria-label={t('finance.goals.saveTo', { name })}
              onClick={() => onMove({ to: id, amounts: pace.perMonth ? [pace.perMonth] : [] })}
            >
              {t('finance.goals.save')}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-label={t('finance.goals.edit', { name })}
            onClick={onEdit}
          >
            {t('finance.edit')}
          </Button>
        </div>
      </GoalGauge>
    </li>
  );
}
