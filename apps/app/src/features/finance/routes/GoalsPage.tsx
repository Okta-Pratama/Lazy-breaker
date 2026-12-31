import { Button, EmptyState, ROW_LINK_CLASS, Skeleton } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { Fold } from '@/shared/Fold';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { PiggyPicture } from '@/shared/pictures/PiggyPicture';
import { GoalItem } from '../components/GoalItem';
import { GoalSheet, type GoalChoice } from '../components/GoalSheet';
import { MoveSheet, type MoveIntent } from '../components/MoveSheet';
import { formatRupiah } from '../lib/format';
import { sortGoals } from '../lib/goals';
import { useFinance } from '../lib/use-finance';

/** Target tabungan (12 §5): terkumpul dari uang yang disisihkan dan sisa pos di akhir bulan. */
export function Component() {
  const { t } = useTranslation();
  const state = useFinance();
  const backTo = useBackTo('/finance');
  const [choice, setChoice] = useState<GoalChoice>(null);
  const [move, setMove] = useState<MoveIntent | null>(null);
  const [showDone, setShowDone] = useState(false);
  if (state && !state.settings.enabled) return <Navigate to="/finance" replace />;
  const goals = sortGoals(state?.goals ?? []);
  const active = goals.filter((g) => !g.goal.is_done);
  const done = goals.filter((g) => g.goal.is_done);

  return (
    <Page
      picture={<PiggyPicture />}
      title={t('finance.goals.title')}
      description={t('finance.goals.description')}
      backTo={backTo}
      actions={
        goals.length > 0 ? (
          <Button onClick={() => setChoice('new')}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('finance.goals.add')}
          </Button>
        ) : null
      }
    >
      {!state ? (
        <Skeleton className="h-40 w-full" />
      ) : goals.length === 0 ? (
        <EmptyState
          title={t('finance.goals.emptyTitle')}
          description={t('finance.goals.emptyBody')}
          action={{ label: t('finance.goals.add'), onClick: () => setChoice('new') }}
        />
      ) : (
        <div className="flex flex-col gap-10">
          {active.length > 0 ? (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-14 border-t max-lg:divide-y lg:grid-cols-2">
              {active.map((g) => (
                <GoalItem
                  key={g.goal.id}
                  state={state}
                  goal={g}
                  onEdit={() => setChoice(g)}
                  onMove={setMove}
                />
              ))}
            </ul>
          ) : null}
          {done.length > 0 ? (
            <div className="border-y">
              <Fold open={showDone} onToggle={() => setShowDone((v) => !v)}>
                {t('finance.goals.doneCount', { count: done.length })}
              </Fold>
              {showDone ? (
                <ul className="divide-y border-t text-sm">
                  {done.map((g) => (
                    <li
                      key={g.goal.id}
                      className="relative flex flex-wrap items-center justify-between gap-x-4 py-3"
                    >
                      <button
                        type="button"
                        className={`min-w-0 flex-[1_1_8rem] text-left wrap-break-word ${ROW_LINK_CLASS}`}
                        onClick={() => setChoice(g)}
                      >
                        {g.goal.name}
                      </button>
                      <span className="text-muted-foreground tabular-nums">
                        {formatRupiah(g.saved)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
      {state ? (
        <>
          <GoalSheet state={state} choice={choice} onClose={() => setChoice(null)} />
          <MoveSheet state={state} intent={move} onClose={() => setMove(null)} />
        </>
      ) : null}
    </Page>
  );
}
