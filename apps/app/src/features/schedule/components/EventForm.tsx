import { formatMinutes } from '@/shared/format-minutes';
import { dayOfWeek, WEEKDAYS, type RepeatSpec, type Weekday } from '@lazy-breaker/core';
import { Button, cn, TextField } from '@lazy-breaker/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGuardSettings, type EventSound } from '@/app/data/guard-settings';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Fold } from '@/shared/Fold';
import {
  CATEGORIES,
  categoryDefaults,
  sleepDuration,
  wakeTimeOf,
  type DraftError,
  type EventDraft,
} from '../lib/draft';

const REMINDER_OPTIONS = [0, 5, 10, 15, 30, 60, 120, 1440] as const;
/** Pilihan cepat durasi; angka lain tetap bisa diketik. */
const DURATION_PRESETS = [30, 60, 90, 120] as const;
const SELECT_CLASS =
  'h-11 min-w-32 max-w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15';

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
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

function ToggleChip({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-input px-4 text-sm font-medium transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
        checked ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-secondary',
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  );
}

/** Suara HP selama jadwal ini, mengalahkan pilihan kategorinya di Alarm & Kunci (About #167). */
function SoundChoice({
  draft,
  onChange,
}: {
  draft: EventDraft;
  onChange: (sound: EventSound) => void;
}) {
  const { t } = useTranslation();
  const settings = useGuardSettings()?.autoSilence;
  const byCategory = settings?.categories[draft.category] ?? 'normal';
  return (
    <>
      <ChoiceGroup
        name="sound"
        legend={t('schedule.form.sound')}
        value={draft.sound}
        onChange={onChange}
        options={(['auto', 'normal', 'vibrate', 'silent'] as const).map((m) => ({
          value: m,
          labelKey: `schedule.form.soundModes.${m}`,
        }))}
      />
      <p className="-mt-4 text-sm text-muted-foreground">
        {settings && !settings.enabled
          ? t('schedule.form.soundHints.off')
          : t(`schedule.form.soundHints.${draft.sound}`, {
              mode: t(`schedule.form.soundModes.${byCategory}`).toLocaleLowerCase(),
            })}
      </p>
    </>
  );
}

function weekdayOfDate(day: string): Weekday {
  return WEEKDAYS[(dayOfWeek(day) + 6) % 7] ?? 'MO';
}

/** Pemilih ramah: "Setiap [3] [minggu] pada [Sab]" (03 §3.2). */
function RepeatPicker({
  draft,
  onChange,
  error,
}: {
  draft: EventDraft;
  onChange: (repeat: RepeatSpec) => void;
  error: boolean;
}) {
  const { t } = useTranslation();
  const [showPattern, setShowPattern] = useState(false);
  const repeat = draft.repeat;
  if (!repeat) {
    return draft.customRule ? (
      <p className="text-sm text-muted-foreground">
        {t('schedule.repeat.custom', { rule: draft.customRule })}
      </p>
    ) : null;
  }
  // Rutin biasa = tiap minggu pada hari tertentu: cukup pilih hari (About #154). Pola lain
  // (tiap 2 minggu, bulanan) tetap bisa dibuka lewat "Ubah pola".
  const simple =
    !showPattern && draft.kind === 'routine' && repeat.freq === 'weekly' && repeat.interval === 1;
  const startDay = Number(draft.startDate.slice(8, 10));
  const startWeekday = weekdayOfDate(draft.startDate);
  const nth = Math.min(4, Math.ceil(startDay / 7)) as 1 | 2 | 3 | 4;

  function setFreq(freq: RepeatSpec['freq']) {
    const interval = repeat?.interval ?? 1;
    if (freq === 'weekly') onChange({ freq, interval, days: [startWeekday] });
    else if (freq === 'monthly') onChange({ freq, interval, monthDay: startDay });
    else onChange({ freq, interval });
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-sm font-medium">
        {simple ? t('schedule.repeat.weeklyOn') : t('schedule.form.repeat')}
      </legend>
      {simple ? null : (
        <div className="flex flex-wrap items-end gap-4">
          <TextField
            label={t('schedule.repeat.every')}
            type="number"
            min={1}
            max={99}
            className="w-24"
            value={repeat.interval}
            onChange={(e) =>
              onChange({
                ...repeat,
                interval: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
              })
            }
          />
          <Select
            label={t('schedule.repeat.unit')}
            value={repeat.freq}
            onChange={(v) => setFreq(v as RepeatSpec['freq'])}
          >
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((f) => (
              <option key={f} value={f}>
                {t(`schedule.repeat.freq.${f}`)}
              </option>
            ))}
          </Select>
        </div>
      )}
      {repeat.freq === 'weekly' ? (
        <div className="flex flex-col gap-2">
          {simple ? null : (
            <span className="text-sm font-medium">{t('schedule.repeat.onDays')}</span>
          )}
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => (
              <ToggleChip
                key={day}
                checked={repeat.days.includes(day)}
                onChange={(on) =>
                  onChange({
                    ...repeat,
                    days: on ? [...repeat.days, day] : repeat.days.filter((d) => d !== day),
                  })
                }
              >
                {t(`schedule.weekdays.${day}`)}
              </ToggleChip>
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {t('schedule.form.errors.days')}
            </p>
          ) : null}
        </div>
      ) : null}
      {repeat.freq === 'monthly' ? (
        <ChoiceGroup
          name="monthly-mode"
          legend={t('schedule.repeat.monthlyMode')}
          value={'monthDay' in repeat ? 'monthDay' : 'weekday'}
          onChange={(mode) =>
            onChange(
              mode === 'monthDay'
                ? { freq: 'monthly', interval: repeat.interval, monthDay: startDay }
                : {
                    freq: 'monthly',
                    interval: repeat.interval,
                    weekdays: [{ nth, day: startWeekday }],
                  },
            )
          }
          options={[
            { value: 'monthDay', label: t('schedule.repeat.monthDay', { day: startDay }) },
            {
              value: 'weekday',
              label: t('schedule.repeat.nthWeekday', {
                nth: t(`schedule.repeat.nth.${nth}`),
                weekday: t(`schedule.weekdaysLong.${startWeekday}`),
              }),
            },
          ]}
        />
      ) : null}
      {simple ? (
        <Button
          type="button"
          variant="link"
          size="link"
          className="self-start"
          onClick={() => setShowPattern(true)}
        >
          {t('schedule.repeat.changePattern')}
        </Button>
      ) : null}
    </fieldset>
  );
}

/** Form detail jadwal; dipakai wizard dan halaman ubah. */
export function EventForm({
  draft,
  onChange,
  errors,
}: {
  draft: EventDraft;
  onChange: (draft: EventDraft) => void;
  errors: readonly DraftError[];
}) {
  const { t } = useTranslation();
  const set = (patch: Partial<EventDraft>) => onChange({ ...draft, ...patch });
  const isSleep = draft.kind === 'sleep';
  const repeating = draft.repeat !== null || draft.customRule !== null;
  const hours = Math.floor(draft.durationMinutes / 60);
  const minutes = draft.durationMinutes % 60;
  const [moreOpen, setMoreOpen] = useState(false);
  // Isian yang tersembunyi tetap harus terlihat bila ada kesalahan di dalamnya.
  const showMore = moreOpen || errors.includes('until');
  const moreId = useId();

  return (
    <div className="flex flex-col gap-6">
      <TextField
        label={t('schedule.form.title')}
        value={draft.title}
        maxLength={120}
        error={errors.includes('title') ? t('schedule.form.errors.title') : null}
        onChange={(e) => set({ title: e.target.value })}
      />

      {!isSleep ? (
        <Select
          label={t('schedule.form.category')}
          value={draft.category}
          onChange={(category) => set({ category, ...categoryDefaults(category) })}
        >
          {CATEGORIES.filter((c) => c !== 'tidur').map((c) => (
            <option key={c} value={c}>
              {t(`schedule.categories.${c}`)}
            </option>
          ))}
        </Select>
      ) : null}

      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={repeating ? t('schedule.form.startDate') : t('schedule.form.date')}
          type="date"
          value={draft.startDate}
          onChange={(e) => e.target.value && set({ startDate: e.target.value })}
        />
        {isSleep ? (
          <TextField
            label={t('schedule.form.sleepTime')}
            type="time"
            value={draft.startTime}
            onChange={(e) => e.target.value && set({ startTime: e.target.value })}
          />
        ) : !draft.allDay ? (
          <TextField
            label={t('schedule.form.time')}
            type="time"
            value={draft.startTime}
            onChange={(e) => e.target.value && set({ startTime: e.target.value })}
          />
        ) : null}
      </div>

      {isSleep ? (
        <div className="flex flex-col gap-2">
          <TextField
            label={t('schedule.form.wakeTime')}
            type="time"
            value={wakeTimeOf(draft)}
            onChange={(e) =>
              e.target.value &&
              set({ durationMinutes: sleepDuration(draft.startTime, e.target.value) })
            }
          />
          <p className="text-sm text-muted-foreground">
            {t('schedule.form.sleepDurationHint', { hours, minutes })}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-4">
          {!draft.allDay ? (
            <TextField
              label={t('schedule.form.duration')}
              type="number"
              min={1}
              max={1440}
              className="w-32"
              value={draft.durationMinutes}
              error={errors.includes('duration') ? t('schedule.form.errors.duration') : null}
              onChange={(e) => set({ durationMinutes: Number(e.target.value) || 0 })}
            />
          ) : null}
          {!draft.allDay
            ? DURATION_PRESETS.map((preset) => (
                <ToggleChip
                  key={preset}
                  checked={draft.durationMinutes === preset}
                  onChange={() => set({ durationMinutes: preset })}
                >
                  {formatMinutes(preset, t)}
                </ToggleChip>
              ))
            : null}
          <ToggleChip checked={draft.allDay} onChange={(allDay) => set({ allDay })}>
            {t('schedule.form.allDay')}
          </ToggleChip>
        </div>
      )}

      {!isSleep ? (
        <RepeatPicker
          draft={draft}
          onChange={(repeat) => set({ repeat })}
          error={errors.includes('days')}
        />
      ) : null}

      <div className="border-y">
        <Fold
          open={showMore}
          controls={moreId}
          onToggle={() => setMoreOpen((open) => !open)}
          className="py-3"
        >
          <span className="flex flex-col">
            <span className="font-medium text-foreground">{t('schedule.form.more')}</span>
            {showMore ? null : (
              <span className="text-sm">
                {t('schedule.form.moreSummary', {
                  priority: t(`schedule.form.priorities.${String(draft.priority)}`),
                  guard: t(`schedule.form.guardModes.${draft.guardMode}`),
                  count: draft.reminderOffsets.length,
                  reminders: draft.reminderOffsets.length,
                })}
              </span>
            )}
          </span>
        </Fold>
        {showMore ? (
          <div id={moreId} className="flex flex-col gap-6 pt-3 pb-6">
            {repeating ? (
              <TextField
                label={t('schedule.form.until')}
                type="date"
                value={draft.untilDate ?? ''}
                min={draft.startDate}
                error={errors.includes('until') ? t('schedule.form.errors.until') : null}
                onChange={(e) => set({ untilDate: e.target.value || null })}
              />
            ) : null}

            <ChoiceGroup
              name="priority"
              legend={t('schedule.form.priority')}
              value={String(draft.priority) as '1' | '2' | '3'}
              onChange={(p) => set({ priority: Number(p) as 1 | 2 | 3 })}
              options={(['3', '2', '1'] as const).map((p) => ({
                value: p,
                labelKey: `schedule.form.priorities.${p}`,
              }))}
            />
            <p className="-mt-4 text-sm text-muted-foreground">
              {t(`schedule.form.priorityHints.${String(draft.priority)}`)}
            </p>

            <ChoiceGroup
              name="guard"
              legend={t('schedule.form.guard')}
              value={draft.guardMode}
              onChange={(guardMode) => set({ guardMode })}
              options={(['none', 'focus', 'strict'] as const).map((m) => ({
                value: m,
                labelKey: `schedule.form.guardModes.${m}`,
              }))}
            />
            <p className="-mt-4 text-sm text-muted-foreground">
              {t(`schedule.form.guardHints.${draft.guardMode}`)}
            </p>

            <SoundChoice draft={draft} onChange={(sound) => set({ sound })} />

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">{t('schedule.form.reminders')}</legend>
              <div className="flex flex-wrap gap-2">
                {REMINDER_OPTIONS.map((offset) => (
                  <ToggleChip
                    key={offset}
                    checked={draft.reminderOffsets.includes(offset)}
                    onChange={(on) =>
                      set({
                        reminderOffsets: on
                          ? [...draft.reminderOffsets, offset]
                          : draft.reminderOffsets.filter((o) => o !== offset),
                      })
                    }
                  >
                    {offset === 0
                      ? t('schedule.form.reminderAtStart')
                      : offset >= 60
                        ? t('schedule.form.reminderHours', { count: offset / 60 })
                        : t('schedule.form.reminderMinutes', { count: offset })}
                  </ToggleChip>
                ))}
              </div>
            </fieldset>

            {!isSleep ? (
              <TextField
                label={t('schedule.form.location')}
                value={draft.location}
                maxLength={200}
                onChange={(e) => set({ location: e.target.value })}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
