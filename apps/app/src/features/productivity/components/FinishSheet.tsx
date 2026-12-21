import { finishSessionPatch, type RowOf } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatClockDuration } from '../lib/duration';
import type { FinishDetails } from '../lib/timer-actions';

type Session = RowOf<'activity_sessions'>;
type Rating = '' | '1' | '2' | '3' | '4' | '5';

export interface FinishSheetProps {
  open: boolean;
  session: Session | null;
  pausedAt: string | null;
  types: RowOf<'activity_types'>[];
  pomodoro: { focus: number; shortBreak: number; longBreak: number; every: number } | null;
  onClose: () => void;
  onSave: (
    session: Session,
    details: Omit<FinishDetails, 'pausedAt' | 'pomodoro'>,
  ) => Promise<void>;
  onDiscard: (session: Session) => Promise<void>;
}

/** Dialog selesai (05 §3): konfirmasi jenis, catatan, rating fokus 1–5 (opsional). */
export function FinishSheet(props: FinishSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <SheetContent className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <SheetTitle>{t('focus.timer.finishTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{t('focus.timer.finishTitle')}</SheetDescription>
        {props.open && props.session ? (
          <FinishForm key={props.session.id} {...props} session={props.session} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function FinishForm({
  session,
  pausedAt,
  types,
  pomodoro,
  onClose,
  onSave,
  onDiscard,
}: FinishSheetProps & { session: Session }) {
  const { t } = useTranslation();
  // Waktu selesai dibekukan saat dialog dibuka: lama mengisi catatan tidak ikut dihitung.
  const [endedAt] = useState(() => new Date());
  const [typeId, setTypeId] = useState(session.activity_type_id);
  const [note, setNote] = useState(session.note ?? '');
  const [rating, setRating] = useState<Rating>('');
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const preview = finishSessionPatch(session, {
    endedAt,
    pausedAt,
    ...(session.source === 'pomodoro' && pomodoro ? { pomodoro } : {}),
  });

  return (
    <form
      className="flex flex-col gap-4 py-2"
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        void onSave(session, {
          endedAt,
          activityTypeId: typeId,
          note: note.trim() === '' ? null : note.trim(),
          focusRating: rating === '' ? null : Number(rating),
        }).finally(() => setBusy(false));
      }}
    >
      <p className="text-sm">
        {t('focus.timer.activeSummary', { time: formatClockDuration(preview.active_seconds) })}
      </p>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('focus.timer.type')}
        <select
          value={typeId}
          onChange={(e) => setTypeId(e.target.value)}
          className="h-11 rounded-md border border-input bg-card px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        >
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('focus.timer.note')}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={1000}
          className="rounded-md border border-input bg-card p-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        />
      </label>
      <ChoiceGroup<Rating>
        name="focus-rating"
        legend={t('focus.timer.rating')}
        value={rating}
        onChange={setRating}
        options={[
          { value: '', labelKey: 'focus.timer.ratingNone' },
          ...(['1', '2', '3', '4', '5'] as const).map((r) => ({ value: r, label: r })),
        ]}
      />
      <p className="text-xs text-muted-foreground">{t('focus.timer.ratingHint')}</p>
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          className="text-destructive"
          onClick={() => setConfirmDiscard(true)}
        >
          <Trash2 aria-hidden="true" strokeWidth={1.75} />
          {t('focus.timer.discard')}
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('focus.timer.keepGoing')}
          </Button>
          <Button type="submit" disabled={busy}>
            {t('focus.timer.save')}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title={t('focus.timer.discardTitle')}
        description={t('focus.timer.discardBody')}
        confirmLabel={t('focus.timer.discard')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={() => void onDiscard(session)}
      />
    </form>
  );
}
