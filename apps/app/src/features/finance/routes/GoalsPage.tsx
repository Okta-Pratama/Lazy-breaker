import { useUndoable } from '@/shared/use-undoable';
import { Button, ConfirmDialog, Skeleton } from '@lazy-breaker/ui';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { NewGoalForm, SaveToGoalForm } from '../components/GoalForms';
import { formatDay, formatRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/** Target tabungan + progres (12 §5). Terkumpul = Σ transfer masuk. */
export function Component() {
  const { t, i18n } = useTranslation();
  const state = useFinance();
  const repo = useRepository('finance_goals');
  const [removing, setRemoving] = useState<string | null>(null);
  const undoable = useUndoable();
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;

  return (
    <Page
      title={t('finance.goals.title')}
      description={t('finance.goals.description')}
      backTo="/finance"
    >
      {state ? (
        <div className="flex flex-col gap-8">
          {state.goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('finance.goals.empty')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {state.goals.map(({ goal, saved }) => {
                const pct = Math.min(100, Math.round((saved / goal.target_amount) * 100));
                return (
                  <li key={goal.id} className="rounded-lg border bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-medium">
                          {goal.is_done ? (
                            <CheckCircle2
                              aria-hidden="true"
                              className="size-4 text-success"
                              strokeWidth={1.75}
                            />
                          ) : null}
                          {goal.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t('finance.goals.progress', {
                            saved: formatRupiah(saved),
                            target: formatRupiah(goal.target_amount),
                            percent: pct,
                          })}
                          {goal.due_date
                            ? ` · ${t('finance.goals.dueOn', { date: formatDay(goal.due_date, i18n.language) })}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void repo?.update(goal.id, { is_done: !goal.is_done })}
                        >
                          {goal.is_done ? t('finance.goals.reopen') : t('finance.goals.markDone')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t('finance.goals.delete', { name: goal.name })}
                          onClick={() => setRemoving(goal.id)}
                        >
                          <Trash2 aria-hidden="true" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </div>
                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"
                      role="progressbar"
                      aria-label={goal.name}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                    >
                      <div
                        className="h-full rounded-full bg-success"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <section aria-labelledby="goal-new">
            <h2 id="goal-new" className="mb-3 text-base font-semibold">
              {t('finance.goals.newTitle')}
            </h2>
            <NewGoalForm />
          </section>
          {state.goals.length > 0 ? (
            <section aria-labelledby="goal-save">
              <h2 id="goal-save" className="mb-3 text-base font-semibold">
                {t('finance.goals.saveTitle')}
              </h2>
              <SaveToGoalForm state={state} />
            </section>
          ) : null}
        </div>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={t('finance.goals.deleteTitle')}
        description={t('finance.goals.deleteDescription')}
        confirmLabel={t('finance.goals.deleteConfirm')}
        cancelLabel={t('finance.cancel')}
        destructive
        onConfirm={() => {
          if (removing && repo)
            void undoable(t('finance.goals.entry'), ['finance_goals'], () =>
              repo.softDelete(removing),
            );
          setRemoving(null);
        }}
      />
    </Page>
  );
}
