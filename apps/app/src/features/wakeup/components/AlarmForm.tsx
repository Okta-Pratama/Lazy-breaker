import { PRAYER_ORDER, type PrayerName, type RowOf } from '@lazy-breaker/core';
import { cn, TextField } from '@lazy-breaker/ui';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import {
  BUILTIN_SOUNDS,
  CHALLENGE_TYPES,
  OBJECT_TARGETS,
  POSE_MOVES,
  type AlarmDraft,
  type ChallengeType,
  type DraftError,
} from '../lib/alarm-draft';

const SELECT_CLASS =
  'h-11 w-full rounded-md border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const RAMP_OPTIONS = [0, 15, 30, 60] as const;
const SNOOZE_OPTIONS = [0, 1, 2, 3] as const;
const MAX_RING_OPTIONS = [5, 10, 15, 30] as const;
const OFFSETS = [-60, -45, -30, -20, -15, -10, -5, 0, 5, 10, 15, 20, 30, 45, 60];

/** Pilihan geser menit; nilai lama di luar daftar (dari perangkat lain) tetap ditampilkan. */
function offsetOptions(current: number): number[] {
  return OFFSETS.includes(current) ? OFFSETS : [...OFFSETS, current].sort((a, b) => a - b);
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        className={SELECT_CLASS}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
    </div>
  );
}

function Chip({
  checked,
  onChange,
  children,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
        checked ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-secondary',
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  );
}

function toggleIn<T>(list: readonly T[], item: T, on: boolean): T[] {
  return on ? [...list.filter((x) => x !== item), item] : list.filter((x) => x !== item);
}

/** Isian alarm (08 §2): 3 mode waktu, tantangan, lalu suara & snooze. */
export function AlarmForm({
  draft,
  onChange,
  errors,
  events,
}: {
  draft: AlarmDraft;
  onChange: (patch: Partial<AlarmDraft>) => void;
  errors: readonly DraftError[];
  /** Event yang bisa ditautkan (punya jam, bukan seharian). */
  events: readonly RowOf<'events'>[];
}) {
  const { t } = useTranslation();
  const error = (key: DraftError) => (errors.includes(key) ? t(`wakeup.form.errors.${key}`) : null);
  const errorText = (key: DraftError) =>
    errors.includes(key) ? (
      <p role="alert" className="text-sm text-destructive">
        {t(`wakeup.form.errors.${key}`)}
      </p>
    ) : null;

  return (
    <div className="flex flex-col gap-6">
      <TextField
        label={t('wakeup.form.label')}
        placeholder={t('wakeup.form.labelPlaceholder')}
        value={draft.label}
        maxLength={60}
        error={error('labelRequired')}
        onChange={(e) => onChange({ label: e.target.value })}
      />

      <ChoiceGroup
        name="time-mode"
        legend={t('wakeup.form.timeMode')}
        value={draft.timeMode}
        onChange={(timeMode) => onChange({ timeMode })}
        options={(['fixed', 'linked_event', 'linked_prayer'] as const).map((value) => ({
          value,
          labelKey: `wakeup.form.modes.${value}`,
        }))}
      />

      {draft.timeMode === 'fixed' ? (
        <>
          <TextField
            type="time"
            label={t('wakeup.form.time')}
            value={draft.time}
            error={error('timeRequired')}
            className="max-w-40"
            onChange={(e) => onChange({ time: e.target.value })}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{t('wakeup.form.repeat')}</legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <Chip
                  key={day}
                  label={t(`wakeup.daysLong.${String(day)}`)}
                  checked={draft.repeatDays.includes(day)}
                  onChange={(on) => onChange({ repeatDays: toggleIn(draft.repeatDays, day, on) })}
                >
                  {t(`wakeup.days.${String(day)}`)}
                </Chip>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">{t('wakeup.form.repeatHint')}</p>
          </fieldset>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {draft.timeMode === 'linked_event' ? (
            events.length === 0 ? (
              <p className="text-sm text-muted-foreground sm:col-span-2">
                {t('wakeup.form.noEvents')}
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-1">
                  <Select
                    label={t('wakeup.form.event')}
                    value={draft.linkedEventId ?? ''}
                    onChange={(v) => onChange({ linkedEventId: v === '' ? null : v })}
                  >
                    <option value="">{t('wakeup.form.eventPlaceholder')}</option>
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                      </option>
                    ))}
                  </Select>
                  {errorText('eventRequired')}
                </div>
                <Select
                  label={t('wakeup.form.anchor')}
                  value={draft.linkedAnchor}
                  onChange={(v) => onChange({ linkedAnchor: v === 'start' ? 'start' : 'end' })}
                >
                  <option value="start">{t('wakeup.form.anchors.start')}</option>
                  <option value="end">{t('wakeup.form.anchors.end')}</option>
                </Select>
              </>
            )
          ) : (
            <Select
              label={t('wakeup.form.prayer')}
              value={draft.linkedPrayer}
              onChange={(v) => {
                const prayer = PRAYER_ORDER.find((p) => p === v);
                if (prayer) onChange({ linkedPrayer: prayer satisfies PrayerName });
              }}
            >
              {PRAYER_ORDER.map((p) => (
                <option key={p} value={p}>
                  {t(`schedule.prayers.${p}`)}
                </option>
              ))}
            </Select>
          )}
          <Select
            label={t('wakeup.form.offset')}
            value={String(draft.offsetMinutes)}
            onChange={(v) => onChange({ offsetMinutes: Number(v) })}
          >
            {offsetOptions(draft.offsetMinutes).map((m) => (
              <option key={m} value={m}>
                {m === 0
                  ? t('wakeup.form.offsetExact')
                  : t(m < 0 ? 'wakeup.form.offsetBefore' : 'wakeup.form.offsetAfter', {
                      count: Math.abs(m),
                    })}
              </option>
            ))}
          </Select>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t('wakeup.form.challenges')}</legend>
        <ul className="flex flex-col gap-2">
          {CHALLENGE_TYPES.map((type: ChallengeType) => {
            const checked = draft.challenges.includes(type);
            return (
              <li key={type}>
                <label
                  className={cn(
                    'flex min-h-11 cursor-pointer items-start gap-3 rounded-md border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                    checked && 'border-primary bg-accent/50',
                  )}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 size-5"
                    checked={checked}
                    onChange={(e) =>
                      onChange({ challenges: toggleIn(draft.challenges, type, e.target.checked) })
                    }
                  />
                  <span>
                    <span className="block font-medium">{t(`wakeup.challenge.${type}`)}</span>
                    <span className="block text-muted-foreground">
                      {t(`wakeup.challengeDesc.${type}`)}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        {errorText('challengeRequired')}
        <p className="text-sm text-muted-foreground">{t('wakeup.form.challengesHint')}</p>
      </fieldset>

      {draft.challenges.includes('object') ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{t('wakeup.form.objectTargets')}</legend>
          <div className="flex flex-wrap gap-2">
            {OBJECT_TARGETS.map((target) => (
              <Chip
                key={target}
                checked={draft.objectTargets.includes(target)}
                onChange={(on) =>
                  onChange({ objectTargets: toggleIn(draft.objectTargets, target, on) })
                }
              >
                {t(`wakeup.objects.${target}`)}
              </Chip>
            ))}
          </div>
          {errorText('objectRequired')}
        </fieldset>
      ) : null}

      {draft.challenges.includes('pose') ? (
        <Select
          label={t('wakeup.form.poseMove')}
          value={draft.poseMove}
          onChange={(v) => {
            const move = POSE_MOVES.find((m) => m === v);
            if (move) onChange({ poseMove: move });
          }}
        >
          {POSE_MOVES.map((m) => (
            <option key={m} value={m}>
              {t(`wakeup.poses.${m}`)}
            </option>
          ))}
        </Select>
      ) : null}

      {draft.challenges.length > 1 ? (
        <ChoiceGroup
          name="challenge-mode"
          legend={t('wakeup.form.challengeMode')}
          value={draft.challengeMode}
          onChange={(challengeMode) => onChange({ challengeMode })}
          options={(['sequence', 'random_one'] as const).map((value) => ({
            value,
            labelKey: `wakeup.form.challengeModes.${value}`,
          }))}
        />
      ) : null}

      <details className="rounded-lg border p-4 [&[open]>summary]:mb-4">
        <summary className="cursor-pointer text-sm font-medium">
          {t('wakeup.form.advanced')}
        </summary>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t('wakeup.form.sound')}
            value={draft.sound}
            onChange={(sound) => onChange({ sound })}
          >
            {BUILTIN_SOUNDS.map((s) => (
              <option key={s} value={s}>
                {t(`wakeup.form.sounds.${s.replace('builtin:', '')}`)}
              </option>
            ))}
          </Select>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wake-volume" className="text-sm font-medium">
              {t('wakeup.form.volume', { value: draft.volumePercent })}
            </label>
            <input
              id="wake-volume"
              type="range"
              min={10}
              max={100}
              step={10}
              className="h-11"
              value={draft.volumePercent}
              onChange={(e) => onChange({ volumePercent: Number(e.target.value) })}
            />
          </div>
          <Select
            label={t('wakeup.form.ramp')}
            value={String(draft.rampSeconds)}
            onChange={(v) => onChange({ rampSeconds: Number(v) })}
          >
            {RAMP_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 0 ? t('wakeup.form.rampNone') : t('wakeup.form.seconds', { count: s })}
              </option>
            ))}
          </Select>
          <Select
            label={t('wakeup.form.maxRing')}
            value={String(draft.maxRingMinutes)}
            onChange={(v) => onChange({ maxRingMinutes: Number(v) })}
          >
            {MAX_RING_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {t('wakeup.form.minutes', { count: m })}
              </option>
            ))}
          </Select>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <Select
              label={t('wakeup.form.snooze')}
              value={String(draft.snoozeMax)}
              onChange={(v) => onChange({ snoozeMax: Number(v) })}
            >
              {SNOOZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n === 0
                    ? t('wakeup.form.snoozeOff')
                    : t('wakeup.form.snoozeTimes', { count: n, minutes: draft.snoozeMinutes })}
                </option>
              ))}
            </Select>
            <p className="text-sm text-muted-foreground">{t('wakeup.form.snoozeHint')}</p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5"
              checked={draft.vibrate}
              onChange={(e) => onChange({ vibrate: e.target.checked })}
            />
            {t('wakeup.form.vibrate')}
          </label>
        </div>
      </details>
    </div>
  );
}
