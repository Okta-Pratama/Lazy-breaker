import type { LocalDay } from '@lazy-breaker/core';
import { TextField } from '@lazy-breaker/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGuardSettings, type EventSound } from '@/app/data/guard-settings';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Fold } from '@/shared/Fold';
import { SelectField } from '@/shared/SelectField';
import { describeEffects, describeReminders, reminderLength } from '../lib/describe';
import { CATEGORIES, categoryDefaults, type DraftError, type EventDraft } from '../lib/draft';
import { ToggleChip } from '@/shared/ToggleChip';
import { WhenFields } from './WhenFields';

const REMINDER_OPTIONS = [0, 5, 10, 15, 30, 60, 120, 1440] as const;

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
    <div className="flex flex-col gap-2">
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
      <p className="text-sm text-muted-foreground">
        {settings && !settings.enabled
          ? t('schedule.form.soundHints.off')
          : t(`schedule.form.soundHints.${draft.sound}`, {
              mode: t(`schedule.form.soundModes.${byCategory}`).toLocaleLowerCase(),
            })}
      </p>
    </div>
  );
}

/** Isian jadwal, dipakai saat membuat dan mengubah. Yang jarang disentuh dilipat (About #154). */
export function EventForm({
  draft,
  onChange,
  errors,
  day,
  onSleep,
}: {
  draft: EventDraft;
  onChange: (draft: EventDraft) => void;
  errors: readonly DraftError[];
  /** Kejadian yang sedang diubah. */
  day?: LocalDay | undefined;
  /** Memilih kategori Tidur: jam tidur punya isian sendiri. */
  onSleep?: (() => void) | undefined;
}) {
  const { t, i18n } = useTranslation();
  const set = (patch: Partial<EventDraft>) => onChange({ ...draft, ...patch });
  const [open, setOpen] = useState(false);
  const moreId = useId();
  const { priority, guardMode: guard, sound } = draft;
  const quiet = sound === 'silent' || sound === 'vibrate' ? sound : null;
  const summary = [
    describeReminders(draft.reminderOffsets, i18n.language, t),
    ...describeEffects({ priority, guard, sound: quiet }, t).map((effect) => effect.text),
  ];

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {draft.sleep ? null : (
        <TextField
          label={t('schedule.form.title')}
          value={draft.title}
          maxLength={120}
          error={errors.includes('title') ? t('schedule.form.errors.title') : null}
          onChange={(e) => set({ title: e.target.value })}
        />
      )}

      <WhenFields
        draft={draft}
        onChange={onChange}
        errors={errors}
        {...(day ? { day } : {})}
        allDay={!draft.sleep}
        beside={
          <SelectField
            label={t('schedule.form.category')}
            value={draft.category}
            onChange={(category) => {
              if (category === 'tidur' && onSleep) onSleep();
              else set({ category, ...categoryDefaults(category) });
            }}
          >
            {CATEGORIES.filter((c) => c !== 'tidur' || onSleep || draft.category === c).map((c) => (
              <option key={c} value={c}>
                {t(`schedule.categories.${c}`)}
              </option>
            ))}
          </SelectField>
        }
      />

      <div className="border-y">
        <Fold
          open={open}
          controls={moreId}
          onToggle={() => setOpen((shown) => !shown)}
          className="py-3"
        >
          <span className="block font-medium text-foreground">{t('schedule.form.more')}</span>
          {open ? null : <span className="mt-1 block">{summary.join('. ')}.</span>}
        </Fold>
        {open ? (
          <div id={moreId} className="flex flex-col gap-6 pt-3 pb-6">
            <fieldset>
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
                    {offset === 0 ? t('schedule.form.reminderAtStart') : reminderLength(offset, t)}
                  </ToggleChip>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-2">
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
              <p className="text-sm text-muted-foreground">
                {t(`schedule.form.priorityHints.${String(draft.priority)}`)}
              </p>
            </div>

            <div className="flex flex-col gap-2">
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
              <p className="text-sm text-muted-foreground">
                {t(`schedule.form.guardHints.${draft.guardMode}`)}
              </p>
            </div>

            <SoundChoice draft={draft} onChange={(sound) => set({ sound })} />

            {draft.sleep ? null : (
              <TextField
                label={t('schedule.form.location')}
                value={draft.location}
                maxLength={200}
                onChange={(e) => set({ location: e.target.value })}
              />
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
