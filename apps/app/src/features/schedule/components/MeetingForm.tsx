import { WEEKDAYS, dayOfWeek } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { DURATION_PRESETS, type EventDraft } from '../lib/draft';
import { validateMeeting, type MeetingDraft, type MeetingError } from '../lib/meetings';
import { RepeatPicker, ToggleChip } from './EventForm';

/** Formulir rapat: jadwal tanpa pilihan pribadi (prioritas, kunci aplikasi, suara HP). */
export function MeetingForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: MeetingDraft;
  submitLabel: string;
  onSubmit: (draft: MeetingDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<MeetingError[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { event } = draft;
  const set = (patch: Partial<EventDraft>) => setDraft({ ...draft, event: { ...event, ...patch } });
  const repeating = event.repeat !== null || event.customRule !== null;

  async function submit() {
    const found = validateMeeting(draft);
    setErrors(found);
    if (found.length > 0) return;
    setBusy(true);
    setFailed(false);
    try {
      await onSubmit(draft);
    } catch (error) {
      console.error('Rapat gagal disimpan', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      className="flex max-w-2xl flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <TextField
        label={t('meetings.form.title')}
        value={event.title}
        maxLength={120}
        error={errors.includes('title') ? t('schedule.form.errors.title') : null}
        onChange={(e) => set({ title: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={t(repeating ? 'schedule.form.startDate' : 'schedule.form.date')}
          type="date"
          value={event.startDate}
          onChange={(e) => e.target.value && set({ startDate: e.target.value })}
        />
        <TextField
          label={t('schedule.form.time')}
          type="time"
          value={event.startTime}
          onChange={(e) => e.target.value && set({ startTime: e.target.value })}
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <TextField
          label={t('schedule.form.duration')}
          type="number"
          min={1}
          max={1440}
          className="w-32"
          value={event.durationMinutes}
          error={errors.includes('duration') ? t('schedule.form.errors.duration') : null}
          onChange={(e) => set({ durationMinutes: Number(e.target.value) || 0 })}
        />
        {DURATION_PRESETS.map((preset) => (
          <ToggleChip
            key={preset}
            checked={event.durationMinutes === preset}
            onChange={() => set({ durationMinutes: preset })}
          >
            {formatMinutes(preset, t)}
          </ToggleChip>
        ))}
      </div>
      <div className="flex flex-col items-start gap-6">
        <ToggleChip
          checked={repeating}
          onChange={(on) =>
            set(
              on
                ? {
                    kind: 'routine',
                    repeat: {
                      freq: 'weekly',
                      interval: 1,
                      days: [WEEKDAYS[(dayOfWeek(event.startDate) + 6) % 7] ?? 'MO'],
                    },
                  }
                : { kind: 'once', repeat: null, customRule: null, untilDate: null },
            )
          }
        >
          {t('meetings.form.repeating')}
        </ToggleChip>
        {repeating ? (
          <>
            <RepeatPicker
              draft={event}
              onChange={(repeat) => set({ repeat })}
              error={errors.includes('days')}
            />
            <TextField
              label={t('schedule.form.until')}
              type="date"
              value={event.untilDate ?? ''}
              min={event.startDate}
              error={errors.includes('until') ? t('schedule.form.errors.until') : null}
              onChange={(e) => set({ untilDate: e.target.value || null })}
            />
          </>
        ) : null}
      </div>
      <TextField
        label={t('meetings.form.link')}
        type="url"
        inputMode="url"
        placeholder="https://"
        value={draft.link}
        maxLength={500}
        error={errors.includes('link') ? t('meetings.form.linkError') : null}
        onChange={(e) => setDraft({ ...draft, link: e.target.value })}
      />
      <TextField
        label={t('meetings.form.location')}
        value={event.location}
        maxLength={200}
        onChange={(e) => set({ location: e.target.value })}
      />
      <p className="text-sm text-muted-foreground">{t('meetings.form.reach')}</p>
      {failed ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t('schedule.form.saveFailed')}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-4">
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? t('schedule.form.saving') : submitLabel}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
          {t('schedule.form.cancel')}
        </Button>
      </div>
    </form>
  );
}
