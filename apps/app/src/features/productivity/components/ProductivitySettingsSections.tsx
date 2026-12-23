import { useUndoable } from '@/shared/use-undoable';
import { slugFromName, type RowOf } from '@lazy-breaker/core';
import { Button, ConfirmDialog, TextField } from '@lazy-breaker/ui';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { ACTIVITY_ICONS } from '../lib/activity-icons';
import { ActivityIcon } from './ActivityIcon';
import { updateProductivitySettings } from '../lib/settings';

/** Jenis bawaan dari pendaftaran (tidak bisa dihapus, hanya diubah). */
const DEFAULT_SLUGS = new Set([
  'membaca',
  'ngoding',
  'belajar',
  'bekerja',
  'olahraga',
  'menulis',
  'lainnya',
]);

const inputClass =
  'h-11 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm';

export function DailyTarget({ value }: { value: number }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const [text, setText] = useState(String(value));
  const parsed = Number(text);
  const valid = Number.isInteger(parsed) && parsed >= 5 && parsed <= 1440;
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid || !repo || !session) return;
        void updateProductivitySettings(db, repo, session.userId, { dailyTargetMinutes: parsed });
      }}
    >
      <TextField
        className="w-56"
        label={t('focus.settings.dailyTarget')}
        hint={t('focus.settings.dailyTargetHint')}
        type="number"
        inputMode="numeric"
        min={5}
        max={1440}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={valid ? null : t('focus.settings.errors.minutes', { min: 5, max: 1440 })}
      />
      <Button type="submit" disabled={!valid || parsed === value}>
        {t('focus.save')}
      </Button>
    </form>
  );
}

/** Batas idle timer di Ruang Pribadi (0 = mati). Ruang tim memakai batas ruangnya (11 §5.3). */
export function IdleLimit({ value }: { value: number }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const [text, setText] = useState(String(value));
  const parsed = Number(text);
  const valid = Number.isInteger(parsed) && parsed >= 0 && parsed <= 120;
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid || !repo || !session) return;
        void updateProductivitySettings(db, repo, session.userId, {
          idleAutoPauseMinutes: parsed,
        });
      }}
    >
      <TextField
        className="w-56"
        label={t('focus.settings.idleLimit')}
        hint={t('focus.settings.idleLimitHint')}
        type="number"
        inputMode="numeric"
        min={0}
        max={120}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={valid ? null : t('focus.settings.errors.minutes', { min: 0, max: 120 })}
      />
      <Button type="submit" disabled={!valid || parsed === value}>
        {t('focus.save')}
      </Button>
    </form>
  );
}

export function TypeRow({ type }: { type: RowOf<'activity_types'> }) {
  const { t } = useTranslation();
  const repo = useRepository('activity_types');
  const [name, setName] = useState(type.name);
  const [icon, setIcon] = useState(type.icon ?? 'sparkles');
  const [color, setColor] = useState(type.color ?? '#64748B');
  const [weight, setWeight] = useState(String(type.weight));
  const [productive, setProductive] = useState(type.is_productive);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [open, setOpen] = useState(false);
  const undoable = useUndoable();
  const w = Number(weight);
  const valid = name.trim().length > 0 && name.trim().length <= 40 && w >= 0 && w <= 2;
  const dirty =
    name !== type.name ||
    icon !== (type.icon ?? 'sparkles') ||
    color !== (type.color ?? '#64748B') ||
    w !== type.weight ||
    productive !== type.is_productive;
  const deletable = !DEFAULT_SLUGS.has(type.slug);

  return (
    <li className="rounded-lg border bg-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-14 w-full items-center gap-3 rounded-lg px-4 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ActivityIcon icon={type.icon} color={type.color} className="size-5" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{type.name}</span>
          <span className="block text-[13px] text-muted-foreground">
            {t(type.is_productive ? 'focus.settings.counted' : 'focus.settings.notCounted')}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={open ? 'size-4 shrink-0 rotate-180' : 'size-4 shrink-0'}
          strokeWidth={1.75}
        />
      </button>
      <form
        className="flex flex-wrap items-end gap-2 border-t p-4"
        hidden={!open}
        aria-label={type.name}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || !repo) return;
          void repo.update(type.id, {
            name: name.trim(),
            icon,
            color,
            weight: Math.round(w * 100) / 100,
            is_productive: productive,
          });
        }}
      >
        <TextField
          className="min-w-36 flex-1"
          label={t('focus.settings.name')}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
        />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t('focus.settings.icon')}
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className={`${inputClass} font-normal`}
          >
            {Object.keys(ACTIVITY_ICONS).map((key) => (
              <option key={key} value={key}>
                {t(`focus.icons.${key}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t('focus.settings.color')}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-11 w-14 rounded-md border border-input bg-card p-1"
          />
        </label>
        <TextField
          className="w-24"
          label={t('focus.settings.weight')}
          type="number"
          inputMode="decimal"
          step={0.1}
          min={0}
          max={2}
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
        />
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={productive}
            onChange={(e) => setProductive(e.target.checked)}
          />
          {t('focus.settings.productive')}
        </label>
        <Button type="submit" variant="secondary" disabled={!valid || !dirty}>
          {t('focus.save')}
        </Button>
        {deletable ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('focus.settings.deleteType', { name: type.name })}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
          </Button>
        ) : null}
      </form>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('focus.settings.deleteTypeTitle', { name: type.name })}
        description={t('focus.settings.deleteTypeBody')}
        confirmLabel={t('focus.settings.deleteTypeConfirm')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={() => {
          if (repo) void undoable(type.name, ['activity_types'], () => repo.softDelete(type.id));
        }}
      />
    </li>
  );
}

export function AddType({ types }: { types: RowOf<'activity_types'>[] }) {
  const { t } = useTranslation();
  const repo = useRepository('activity_types');
  const [name, setName] = useState('');
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const clean = name.trim().slice(0, 40);
        if (!clean || !repo) return;
        void repo
          .create({
            slug: slugFromName(
              clean,
              types.map((x) => x.slug),
            ),
            name: clean,
            icon: 'sparkles',
            color: '#64748B',
            is_productive: true,
            weight: 1,
            position: types.reduce((m, x) => Math.max(m, x.position), 0) + 1,
          })
          .then(() => setName(''));
      }}
    >
      <TextField
        className="min-w-56 flex-1"
        label={t('focus.settings.newType')}
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
      />
      <Button type="submit" variant="secondary" disabled={!name.trim()}>
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('focus.settings.addType')}
      </Button>
    </form>
  );
}

export function Goals({
  goals,
  types,
}: {
  goals: RowOf<'goals'>[];
  types: RowOf<'activity_types'>[];
}) {
  const { t } = useTranslation();
  const repo = useRepository('goals');
  const undoable = useUndoable();
  const [typeId, setTypeId] = useState(types[0]?.id ?? '');
  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily');
  const [minutes, setMinutes] = useState('30');
  const m = Number(minutes);
  const valid = Number.isInteger(m) && m >= 5 && m <= 10080 && Boolean(typeId);
  const nameOf = (id: string | null) =>
    types.find((x) => x.id === id)?.name ?? t('focus.settings.allTypes');

  return (
    <section aria-labelledby="goals-title" className="flex flex-col gap-3">
      <h2 id="goals-title" className="text-[17px] font-semibold tracking-tight">
        {t('focus.settings.goalsTitle')}
      </h2>
      {goals.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('focus.settings.noGoals')}</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {goals.map((goal) => (
          <li
            key={goal.id}
            className="flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm"
          >
            <span className="flex-1">
              {t(`focus.settings.goalLine.${goal.period}`, {
                type: nameOf(goal.activity_type_id),
                count: goal.target_minutes,
              })}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('focus.settings.deleteGoal', { type: nameOf(goal.activity_type_id) })}
              onClick={() => {
                if (repo)
                  void undoable(t('focus.settings.goalsTitle'), ['goals'], () =>
                    repo.softDelete(goal.id),
                  );
              }}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || !repo) return;
          void repo.create({
            activity_type_id: typeId,
            period,
            target_minutes: m,
            is_active: true,
          });
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t('focus.timer.type')}
          <select
            value={typeId}
            onChange={(e) => setTypeId(e.target.value)}
            className={`${inputClass} font-normal`}
          >
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t('focus.settings.period')}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value === 'weekly' ? 'weekly' : 'daily')}
            className={`${inputClass} font-normal`}
          >
            <option value="daily">{t('focus.settings.daily')}</option>
            <option value="weekly">{t('focus.settings.weekly')}</option>
          </select>
        </label>
        <TextField
          className="w-32"
          label={t('focus.settings.minutes')}
          type="number"
          inputMode="numeric"
          min={5}
          max={10080}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={!valid}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('focus.settings.addGoal')}
        </Button>
      </form>
    </section>
  );
}

/** Waktu menyunting whiteboard dicatat sebagai sesi jenis ini (06 §8); kosong = tidak dicatat. */
export function WorkspaceCountsAs({
  value,
  types,
}: {
  value: string | null;
  types: RowOf<'activity_types'>[];
}) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  // Jenis yang sudah dihapus tetap tampil sebagai "tidak dicatat" (sesi tidak akan dibuat).
  const known = types.some((type) => type.slug === value);
  return (
    <section aria-labelledby="workspace-title" className="flex flex-col gap-2">
      <h2 id="workspace-title" className="text-[17px] font-semibold tracking-tight">
        {t('focus.settings.workspaceTitle')}
      </h2>
      <label className="flex max-w-sm flex-col gap-1.5 text-sm font-medium">
        {t('focus.settings.workspaceLabel')}
        <select
          className={inputClass}
          value={known && value ? value : ''}
          onChange={(e) => {
            if (!repo || !session) return;
            void updateProductivitySettings(db, repo, session.userId, {
              workspaceCountsAs: e.target.value || null,
            });
          }}
        >
          <option value="">{t('focus.settings.workspaceOff')}</option>
          {types.map((type) => (
            <option key={type.id} value={type.slug}>
              {type.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-muted-foreground">{t('focus.settings.workspaceHint')}</p>
    </section>
  );
}
