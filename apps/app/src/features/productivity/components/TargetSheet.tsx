import type { RowOf } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetHeader } from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { StopwatchPicture } from '@/shared/pictures/StopwatchPicture';
import { typeChoices } from '../lib/hooks';
import { updateProductivitySettings } from '../lib/settings';
import { TargetLength } from './TargetLength';

type Goal = RowOf<'goals'>;
type GoalPeriod = Goal['period'];

/** Target harian semua jenis, target baru, atau target satu jenis yang sudah ada. */
export type TargetEdit = 'all' | 'new' | Goal;

interface TargetSheetProps {
  targetMinutes: number;
  types: RowOf<'activity_types'>[];
  goals: Goal[];
  onClose: () => void;
}

export function TargetSheet({
  editing,
  ...props
}: TargetSheetProps & { editing: TargetEdit | null }) {
  const { t } = useTranslation();
  // Isinya bertahan selama lembarnya bergerak keluar.
  const [shown, setShown] = useState(editing);
  if (editing !== null && editing !== shown) setShown(editing);
  return (
    <Sheet open={editing !== null} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader picture={<StopwatchPicture />} closeLabel={t('common.close')}>
          {t(
            shown === 'new'
              ? 'focus.stats.newTarget'
              : shown === 'all'
                ? 'focus.stats.dailyTarget'
                : 'focus.stats.editTarget',
          )}
        </SheetHeader>
        {shown === 'all' ? (
          <DailyForm {...props} />
        ) : shown ? (
          <GoalForm key={shown === 'new' ? shown : shown.id} goal={shown} {...props} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function DailyForm({ targetMinutes, onClose }: TargetSheetProps) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const undoable = useUndoableAction();
  const [minutes, setMinutes] = useState(targetMinutes);
  const save = (e: SyntheticEvent) => {
    e.preventDefault();
    onClose();
    if (!repo || !session || minutes === targetMinutes) return;
    void undoable(
      t('focus.stats.targetSaved.daily', {
        type: t('focus.stats.anyType'),
        time: formatMinutes(minutes, t),
      }),
      ['user_settings'],
      () => updateProductivitySettings(db, repo, session.userId, { dailyTargetMinutes: minutes }),
    );
  };
  return (
    <form className="flex flex-col gap-6" onSubmit={save}>
      <div className="flex flex-col gap-2">
        <TargetLength period="daily" value={minutes} saved={targetMinutes} onChange={setMinutes} />
        <p className="text-sm text-muted-foreground">{t('focus.stats.dailyTargetHint')}</p>
      </div>
      <Actions onClose={onClose} />
    </form>
  );
}

function GoalForm({
  goal,
  types,
  goals,
  onClose,
}: TargetSheetProps & { goal: Exclude<TargetEdit, 'all'> }) {
  const { t } = useTranslation();
  const repo = useRepository('goals');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const existing = goal === 'new' ? null : goal;
  const choices = typeChoices(types, existing?.activity_type_id ?? '').filter(
    (type) => type.is_productive || type.id === existing?.activity_type_id,
  );
  const taken = (typeId: string, period: GoalPeriod) =>
    goals.some(
      (g) =>
        g.id !== existing?.id &&
        g.is_active &&
        g.activity_type_id === typeId &&
        g.period === period,
    );
  const [period, setPeriod] = useState<GoalPeriod>(existing?.period ?? 'daily');
  const [typeId, setTypeId] = useState(
    existing?.activity_type_id ??
      (choices.find((type) => !taken(type.id, 'daily')) ?? choices[0])?.id ??
      '',
  );
  const [minutes, setMinutes] = useState<Record<GoalPeriod, number>>({
    daily: 30,
    weekly: 180,
    ...(existing ? { [existing.period]: existing.target_minutes } : {}),
  });
  const [errors, setErrors] = useState<string[]>([]);
  const form = useFocusError(errors);
  const name = types.find((type) => type.id === typeId)?.name ?? t('focus.stats.anyType');

  const save = (e: SyntheticEvent) => {
    e.preventDefault();
    if (taken(typeId, period)) {
      setErrors([t(`focus.stats.targetTaken.${period}`, { type: name })]);
      return;
    }
    onClose();
    if (!repo || !typeId) return;
    const row = { activity_type_id: typeId, period, target_minutes: minutes[period] };
    void undoable(
      t(`focus.stats.targetSaved.${period}`, {
        type: name,
        time: formatMinutes(minutes[period], t),
      }),
      ['goals'],
      async () => {
        if (existing) await repo.update(existing.id, row);
        else await repo.create({ ...row, is_active: true });
      },
    );
  };

  return (
    <form ref={form} className="flex flex-col gap-6" onSubmit={save}>
      <SelectField
        label={t('focus.timer.type')}
        value={typeId}
        error={errors[0] ?? null}
        onChange={(value) => {
          setTypeId(value);
          setErrors([]);
        }}
      >
        {choices.map((type) => (
          <option key={type.id} value={type.id}>
            {type.name}
          </option>
        ))}
      </SelectField>
      <ChoiceGroup<GoalPeriod>
        name="target-period"
        legend={t('focus.stats.targetWhen')}
        options={[
          { value: 'daily', labelKey: 'focus.stats.everyDay' },
          { value: 'weekly', labelKey: 'focus.stats.everyWeek' },
        ]}
        value={period}
        onChange={(value) => {
          setPeriod(value);
          setErrors([]);
        }}
      />
      <TargetLength
        period={period}
        value={minutes[period]}
        saved={existing?.period === period ? existing.target_minutes : minutes[period]}
        onChange={(value) => setMinutes((m) => ({ ...m, [period]: value }))}
      />
      <Actions
        onClose={onClose}
        {...(existing
          ? {
              onDelete: () => {
                onClose();
                if (!repo) return;
                void undoableDelete(t('focus.stats.targetName', { type: name }), ['goals'], () =>
                  repo.softDelete(existing.id),
                );
              },
            }
          : {})}
      />
    </form>
  );
}

function Actions({ onClose, onDelete }: { onClose: () => void; onDelete?: () => void }) {
  const { t } = useTranslation();
  return (
    <SheetActions
      danger={
        onDelete ? (
          <Button type="button" variant="ghost" className="text-destructive" onClick={onDelete}>
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.stats.deleteTarget')}
          </Button>
        ) : null
      }
    >
      <Button type="button" variant="outline" onClick={onClose}>
        {t('focus.cancel')}
      </Button>
      <Button type="submit">{t('focus.save')}</Button>
    </SheetActions>
  );
}
