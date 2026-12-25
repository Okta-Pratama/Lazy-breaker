import { Button, TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import type { EventDraft } from '../lib/draft';
import { validateMeeting, type MeetingDraft, type MeetingError } from '../lib/meetings';
import { WhenFields } from './WhenFields';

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
  const form = useFocusError(errors);
  const { event } = draft;
  const set = (patch: Partial<EventDraft>) => setDraft({ ...draft, event: { ...event, ...patch } });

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
      ref={form}
      noValidate
      className={SAVE_FORM_CLASS}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="flex max-w-2xl min-w-0 flex-col gap-6">
        <TextField
          label={t('meetings.form.title')}
          value={event.title}
          maxLength={120}
          error={errors.includes('title') ? t('schedule.form.errors.title') : null}
          onChange={(e) => set({ title: e.target.value })}
        />
        <WhenFields
          draft={event}
          onChange={(next) => setDraft({ ...draft, event: next })}
          errors={errors}
          beside={
            <TextField
              label={t('meetings.form.location')}
              value={event.location}
              maxLength={200}
              onChange={(e) => set({ location: e.target.value })}
            />
          }
        />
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
        <p className="text-sm text-muted-foreground">{t('meetings.form.reach')}</p>
      </div>
      <SaveBar>
        {failed ? (
          <p role="alert" className="w-full text-sm font-medium text-destructive">
            {t('schedule.form.saveFailed')}
          </p>
        ) : null}
        <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
          {t('schedule.form.cancel')}
        </Button>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? t('schedule.form.saving') : submitLabel}
        </Button>
      </SaveBar>
    </form>
  );
}
