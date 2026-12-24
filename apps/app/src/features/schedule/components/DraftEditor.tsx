import { Button, Section } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EventSound } from '@/app/data/guard-settings';
import {
  draftConflicts,
  draftToFields,
  validateDraft,
  type DraftError,
  type EventDraft,
  type EventFields,
} from '../lib/draft';
import { useNow, type ScheduleContext, type ScheduleRows } from '../lib/hooks';
import { currentLocalDay, daysRange } from '../lib/time';
import { ConflictList } from './ConflictList';
import { EventForm } from './EventForm';

/**
 * Form jadwal + pemeriksaan bentrok otomatis sebelum disimpan (03 §3.2 langkah 6).
 * Bentrok berat (Wajib × Wajib) hanya bisa disimpan dengan konfirmasi eksplisit.
 */
export function DraftEditor({
  initial,
  rows,
  ctx,
  replacesId,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: EventDraft;
  rows: ScheduleRows;
  ctx: ScheduleContext;
  replacesId?: string;
  submitLabel: string;
  onSubmit: (fields: EventFields, sound: EventSound) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<DraftError[]>([]);
  const [confirmHard, setConfirmHard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const now = useNow(60_000);
  const valid = validateDraft(draft).length === 0;
  const conflicts = useMemo(() => {
    if (!valid) return null;
    const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = daysRange(today, ctx.settings.conflictLookaheadDays, ctx.timeZone, ctx.dayStart);
    return draftConflicts(draftToFields(draft, ctx.timeZone), rows, ctx, range, replacesId);
  }, [draft, rows, ctx, replacesId, valid, now]);

  const blocked = conflicts?.hasHard === true && !confirmHard;

  async function submit() {
    const found = validateDraft(draft);
    setErrors(found);
    if (found.length > 0 || blocked) return;
    setBusy(true);
    setFailed(false);
    try {
      await onSubmit(draftToFields(draft, ctx.timeZone), draft.sound);
    } catch (error) {
      console.error('Jadwal gagal disimpan', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <EventForm draft={draft} onChange={setDraft} errors={errors} />

      {/* PC: bentrok di samping formulir; HP: di antara isian dan tombol simpan. */}
      {conflicts && conflicts.conflicts.length + conflicts.prayers.length > 0 ? (
        <Section
          id="draft-conflicts"
          title={t('schedule.conflicts.draftTitle')}
          className="lg:sticky lg:top-10 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <ConflictList
            conflicts={conflicts.conflicts}
            prayers={conflicts.prayers}
            timeZone={ctx.timeZone}
          />
          {conflicts.hasHard ? (
            <label className="flex min-h-11 items-center gap-4 border-t py-4 text-sm">
              <input
                type="checkbox"
                className="size-5"
                checked={confirmHard}
                onChange={(e) => setConfirmHard(e.target.checked)}
              />
              {t('schedule.conflicts.confirmHard')}
            </label>
          ) : null}
        </Section>
      ) : null}

      <div className="flex flex-col gap-4 lg:col-start-1">
        {failed ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t('schedule.form.saveFailed')}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-4">
          <Button type="submit" size="lg" disabled={busy || blocked}>
            {busy ? t('schedule.form.saving') : submitLabel}
          </Button>
          <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
            {t('schedule.form.cancel')}
          </Button>
        </div>
      </div>
    </form>
  );
}
