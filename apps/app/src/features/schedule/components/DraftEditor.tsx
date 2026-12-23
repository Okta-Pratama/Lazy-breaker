import { Button } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  onSubmit: (fields: EventFields) => Promise<void>;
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
      await onSubmit(draftToFields(draft, ctx.timeZone));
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
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <EventForm draft={draft} onChange={setDraft} errors={errors} />

      {/* PC: bentrok & tombol simpan di samping form; HP: di bawahnya. */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-8">
        {conflicts && conflicts.conflicts.length + conflicts.prayers.length > 0 ? (
          <section aria-labelledby="draft-conflicts" className="flex flex-col gap-2">
            <h2 id="draft-conflicts" className="text-sm font-semibold">
              {t('schedule.conflicts.draftTitle')}
            </h2>
            <ConflictList
              conflicts={conflicts.conflicts}
              prayers={conflicts.prayers}
              timeZone={ctx.timeZone}
            />
            {conflicts.hasHard ? (
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={confirmHard}
                  onChange={(e) => setConfirmHard(e.target.checked)}
                />
                {t('schedule.conflicts.confirmHard')}
              </label>
            ) : null}
          </section>
        ) : null}

        {failed ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t('schedule.form.saveFailed')}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || blocked}>
            {busy ? t('schedule.form.saving') : submitLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t('schedule.form.cancel')}
          </Button>
        </div>
      </div>
    </form>
  );
}
