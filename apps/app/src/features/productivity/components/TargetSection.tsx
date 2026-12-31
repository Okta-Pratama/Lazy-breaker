import type { RowOf } from '@lazy-breaker/core';
import { Button, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar } from '@/shared/Bar';
import { formatMinutes } from '@/shared/format-minutes';
import { useGoals } from '../lib/hooks';
import type { Stats } from '../lib/use-stats';
import { TargetSheet, type TargetEdit } from './TargetSheet';

/** Target hari ini dan target per jenis; tiap baris membuka lembar ubahnya. */
export function TargetSection({ stats }: { stats: Stats }) {
  const { t } = useTranslation();
  const goals = useGoals();
  const [editing, setEditing] = useState<TargetEdit | null>(null);
  const nameOf = new Map(stats.types.map((type) => [type.id, type.name]));

  const row = (key: string, label: string, done: number, target: number, edit: TargetEdit) => (
    <li key={key} className="relative py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <button type="button" className={ROW_LINK_CLASS} onClick={() => setEditing(edit)}>
          {label}
        </button>
        <span className="text-sm text-muted-foreground tabular-nums">
          {t('focus.stats.progress', {
            done: formatMinutes(done, t),
            target: formatMinutes(target, t),
          })}
        </span>
      </div>
      {/* Melewati target itu bagus, jadi tidak merah. */}
      <Bar part={target > 0 ? done / target : 0} />
    </li>
  );

  return (
    <Section
      id="focus-targets"
      title={t('focus.stats.targets')}
      action={
        <Button variant="link" size="link" className="px-0" onClick={() => setEditing('new')}>
          {t('focus.stats.addTarget')}
        </Button>
      }
    >
      <ul>
        {row(
          'all',
          t('focus.stats.target.daily', { type: t('focus.stats.anyType') }),
          stats.todayMinutes,
          stats.targetMinutes,
          'all',
        )}
        {stats.goals.map((goal) => {
          const edit: RowOf<'goals'> | undefined = goals?.find((g) => g.id === goal.goalId);
          return edit
            ? row(
                goal.goalId,
                t(`focus.stats.target.${goal.period}`, {
                  type: nameOf.get(goal.activityTypeId ?? '') ?? t('focus.stats.anyType'),
                }),
                goal.doneMinutes,
                goal.targetMinutes,
                edit,
              )
            : null;
        })}
      </ul>
      <TargetSheet
        editing={editing}
        targetMinutes={stats.targetMinutes}
        types={stats.types}
        goals={goals ?? []}
        onClose={() => setEditing(null)}
      />
    </Section>
  );
}
