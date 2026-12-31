import { slugFromName, type RowOf } from '@lazy-breaker/core';
import { Button, cn, Sheet, SheetContent, SheetHeader, TextField } from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { StopwatchPicture } from '@/shared/pictures/StopwatchPicture';
import { ACTIVITY_COLORS, activityColor } from '../lib/activity-color';
import { ACTIVITY_ICONS } from '../lib/activity-icons';
import { countingOf, countingPatch } from '../lib/counting';
import { ActivityIcon } from './ActivityIcon';

type ActivityType = RowOf<'activity_types'>;
export type TypeEdit = 'new' | ActivityType;

/** Waktu membaca buku dicatat dengan jenis ini, jadi harus selalu ada (07 §4). */
const READING = 'membaca';
const NONE = 'none';
const NAMED: Record<string, string> = { '2': 'countDouble', '1': 'countFull', '0.5': 'countHalf' };

export function TypeSheet({
  editing,
  all,
  onClose,
}: {
  editing: TypeEdit | null;
  /** Semua jenis, termasuk yang sudah dihapus. */
  all: ActivityType[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  // Isinya bertahan selama lembarnya bergerak keluar.
  const [shown, setShown] = useState(editing);
  if (editing !== null && editing !== shown) setShown(editing);
  return (
    <Sheet open={editing !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader picture={<StopwatchPicture />} closeLabel={t('common.close')}>
          {t(shown === 'new' ? 'focus.settings.newType' : 'focus.settings.editType')}
        </SheetHeader>
        {shown ? (
          <TypeForm
            key={shown === 'new' ? shown : shown.id}
            type={shown === 'new' ? null : shown}
            all={all}
            onClose={onClose}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const cell =
  'flex size-11 cursor-pointer items-center justify-center rounded-md border border-input transition-colors duration-200 hover:bg-secondary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring';
const picked = 'border-primary bg-accent';

function TypeForm({
  type,
  all,
  onClose,
}: {
  type: ActivityType | null;
  all: ActivityType[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const repo = useRepository('activity_types');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const live = all.filter((other) => other.deleted_at === null && other.id !== type?.id);
  // Jenis baru mendapat warna yang belum dipakai, supaya terbedakan di grafik.
  const unused = ACTIVITY_COLORS.find(
    ({ value }) => !live.some((other) => other.color?.toUpperCase() === value),
  );
  const [name, setName] = useState(type?.name ?? '');
  const [icon, setIcon] = useState(type?.icon ?? 'sparkles');
  const [color, setColor] = useState(type?.color ?? unused?.value ?? '#64748B');
  const [counting, setCounting] = useState(type ? countingOf(type) : 1);
  const [errors, setErrors] = useState<string[]>([]);
  const form = useFocusError(errors);

  const clean = name.trim();
  const custom = ACTIVITY_COLORS.every(({ value }) => value !== type?.color?.toUpperCase());
  const colors = [
    ...ACTIVITY_COLORS,
    ...(type?.color && custom ? [{ value: type.color, key: 'own' }] : []),
  ];
  const choices = [2, 1, 0.5].includes(counting ?? 1) ? [2, 1, 0.5] : [2, 1, counting ?? 1, 0.5];

  const save = (e: SyntheticEvent) => {
    e.preventDefault();
    const same = live.some((other) => other.name.trim().toLowerCase() === clean.toLowerCase());
    if (!clean || same) {
      setErrors([t(clean ? 'focus.settings.nameTaken' : 'focus.settings.nameEmpty')]);
      return;
    }
    onClose();
    if (!repo) return;
    const row = { name: clean, icon, color, ...countingPatch(counting, type ?? undefined) };
    void undoable(t('undo.saved', { name: clean }), ['activity_types'], async () => {
      if (type) await repo.update(type.id, row);
      else
        await repo.create({
          ...row,
          // Yang sudah dihapus ikut dihitung: server menyimpan barisnya dan menolak slug kembar.
          slug: slugFromName(
            clean,
            all.map((other) => other.slug),
          ),
          position: Math.max(0, ...all.map((other) => other.position)) + 1,
        });
    });
  };

  return (
    <form ref={form} noValidate className="flex flex-col gap-6" onSubmit={save}>
      <TextField
        label={t('focus.settings.name')}
        value={name}
        maxLength={40}
        error={errors[0] ?? null}
        onChange={(e) => {
          setName(e.target.value);
          setErrors([]);
        }}
      />
      <div>
        <SelectField
          label={t('focus.settings.counting')}
          value={counting === null ? NONE : String(counting)}
          onChange={(value) => setCounting(value === NONE ? null : Number(value))}
        >
          {choices.map((weight) => (
            <option key={weight} value={weight}>
              {NAMED[String(weight)]
                ? t(`focus.settings.${NAMED[String(weight)] ?? ''}`)
                : `${String(Math.round(weight * 100))}%`}
            </option>
          ))}
          <option value={NONE}>{t('focus.settings.countNone')}</option>
        </SelectField>
        <p className="mt-2 text-sm text-muted-foreground">
          {counting === null
            ? t('focus.settings.countNoneNote')
            : t('focus.settings.countNote', { time: formatMinutes(counting * 60, t) })}
        </p>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('focus.settings.icon')}</legend>
        <div className="flex flex-wrap gap-2">
          {Object.keys(ACTIVITY_ICONS).map((key) => (
            <label key={key} className={cn(cell, icon === key && picked)}>
              <input
                type="radio"
                name="type-icon"
                className="sr-only"
                value={key}
                checked={icon === key}
                onChange={() => setIcon(key)}
              />
              <ActivityIcon icon={key} color={color} className="size-5" />
              <span className="sr-only">{t(`focus.icons.${key}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('focus.settings.color')}</legend>
        <div className="flex flex-wrap gap-2">
          {colors.map(({ value, key }) => {
            const on = color.toUpperCase() === value.toUpperCase();
            return (
              <label key={key} className={cn(cell, on && picked)}>
                <input
                  type="radio"
                  name="type-color"
                  className="sr-only"
                  value={value}
                  checked={on}
                  onChange={() => setColor(value)}
                />
                <span
                  aria-hidden="true"
                  className="size-5 rounded-full"
                  style={{ backgroundColor: activityColor(value) }}
                />
                <span className="sr-only">{t(`focus.colors.${key}`)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {type?.slug === READING ? (
        <p className="text-sm text-muted-foreground">{t('focus.settings.readingKept')}</p>
      ) : null}
      <SheetActions
        danger={
          type && type.slug !== READING ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              onClick={() => {
                onClose();
                if (repo)
                  void undoableDelete(type.name, ['activity_types'], () =>
                    repo.softDelete(type.id),
                  );
              }}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('focus.settings.deleteType')}
            </Button>
          ) : null
        }
      >
        <Button type="button" size="lg" variant="outline" onClick={onClose}>
          {t('focus.cancel')}
        </Button>
        <Button type="submit" size="lg">
          {t('focus.save')}
        </Button>
      </SheetActions>
    </form>
  );
}
