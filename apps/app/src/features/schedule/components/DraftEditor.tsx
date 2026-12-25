import type { LocalDay } from '@lazy-breaker/core';
import { Button, Section } from '@lazy-breaker/ui';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import {
  draftConflicts,
  draftToFields,
  validateDraft,
  type DraftError,
  type EventDraft,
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
  day,
  onSleep,
  onSubmit,
  onCancel,
  children,
}: {
  initial: EventDraft;
  rows: ScheduleRows;
  ctx: ScheduleContext;
  replacesId?: string;
  /** Kejadian yang sedang diubah. */
  day?: LocalDay;
  onSleep?: () => void;
  /** `before`: isian saat formulirnya dibuka, untuk mencari apa yang diubah. */
  onSubmit: (draft: EventDraft, before: EventDraft) => Promise<void>;
  onCancel: () => void;
  /** Di bawah isian, mis. tautan ke formulir lain. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const [before] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<DraftError[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [unanswered, setUnanswered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const form = useFocusError(errors);
  const agree = useRef<HTMLInputElement>(null);

  const now = useNow(60_000);
  const valid = validateDraft(draft).length === 0;
  const found = useMemo(() => {
    if (!valid) return null;
    const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = daysRange(today, ctx.settings.conflictLookaheadDays, ctx.timeZone, ctx.dayStart);
    return draftConflicts(draftToFields(draft, ctx.timeZone), rows, ctx, range, replacesId);
  }, [draft, rows, ctx, replacesId, valid, now]);
  const count = found ? found.conflicts.length + found.prayers.length : 0;
  const blocked = found?.hasHard === true && !agreed;

  async function submit() {
    const problems = validateDraft(draft);
    setErrors(problems);
    if (problems.length > 0) return;
    if (blocked) {
      setUnanswered(true);
      agree.current?.focus();
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      await onSubmit(draft, before);
    } catch (error) {
      console.error('Jadwal gagal disimpan', error);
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
      <div className="flex min-w-0 flex-col gap-6">
        <EventForm draft={draft} onChange={setDraft} errors={errors} day={day} onSleep={onSleep} />
        {children}
      </div>

      <div className="max-lg:contents lg:sticky lg:top-10 lg:flex lg:flex-col lg:gap-6">
        {found && count > 0 ? (
          <Section id="draft-conflicts" title={t('schedule.conflicts.draftTitle')}>
            <ConflictList
              conflicts={found.conflicts}
              prayers={found.prayers}
              timeZone={ctx.timeZone}
            />
            {found.hasHard ? (
              <div className="border-t py-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-4 text-sm">
                  <input
                    ref={agree}
                    type="checkbox"
                    className="size-5 shrink-0"
                    checked={agreed}
                    aria-describedby={unanswered && !agreed ? 'agree-error' : undefined}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  {t('schedule.conflicts.confirmHard')}
                </label>
                {unanswered && !agreed ? (
                  <p
                    id="agree-error"
                    role="alert"
                    className="pb-2 text-sm font-medium text-destructive"
                  >
                    {t('schedule.conflicts.confirmFirst')}
                  </p>
                ) : null}
              </div>
            ) : null}
          </Section>
        ) : null}

        <SaveBar
          note={
            count > 0 ? (
              // Bagian bentroknya bisa masih di luar layar.
              <button
                type="button"
                className="-my-2 flex min-h-11 items-center text-left text-sm font-medium text-destructive underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() =>
                  document
                    .getElementById('draft-conflicts')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                {t('schedule.conflicts.found', { count })}
              </button>
            ) : null
          }
        >
          {failed ? (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              {t('schedule.form.saveFailed')}
            </p>
          ) : null}
          <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
            {t('schedule.form.cancel')}
          </Button>
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? t('schedule.form.saving') : t('schedule.form.save')}
          </Button>
        </SaveBar>
      </div>
    </form>
  );
}
