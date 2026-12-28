import { finishSessionPatch, type PomodoroConfig, type RowOf } from '@lazy-breaker/core';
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
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { TextAreaField } from '@/shared/TextAreaField';
import { typeChoices, useAllTypes } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import type { FinishDetails } from '../lib/timer-actions';

type Session = RowOf<'activity_sessions'>;
type Rating = '1' | '2' | '3' | '4' | '5';
const RATINGS: readonly Rating[] = ['1', '2', '3', '4', '5'];

export interface FinishSheetProps {
  open: boolean;
  session: Session | null;
  /** Tugas yang dikerjakan; tanpa itu pekerjaannya ditanyakan. */
  cardTitle: string | undefined;
  /** Tugasnya bisa langsung ditandai selesai dari lembar ini. */
  canComplete: boolean;
  pausedAt: string | null;
  pomodoro: PomodoroConfig | null;
  onClose: () => void;
  onSave: (
    session: Session,
    details: Omit<FinishDetails, 'pausedAt' | 'pomodoro'>,
    taskDone: boolean,
  ) => Promise<void>;
  onDiscard: (session: Session) => Promise<void>;
}

/**
 * Lembar selesai (05 §3): lamanya, tugasnya sudah selesai atau belum, catatan, dan seberapa fokus
 * (opsional).
 */
export function FinishSheet(props: FinishSheetProps) {
  return (
    <Sheet open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <SheetContent>
        {props.open && props.session ? (
          <FinishForm key={props.session.id} {...props} session={props.session} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function FinishForm({
  session,
  cardTitle,
  canComplete,
  pausedAt,
  pomodoro,
  onClose,
  onSave,
  onDiscard,
}: FinishSheetProps & { session: Session }) {
  const { t } = useTranslation();
  const types = useAllTypes();
  // Waktu selesai dibekukan saat lembar dibuka: lama mengisi catatan tidak ikut dihitung.
  const [endedAt] = useState(() => new Date());
  const [typeId, setTypeId] = useState(session.activity_type_id);
  const [note, setNote] = useState(session.note ?? '');
  const [rating, setRating] = useState<Rating | null>(null);
  const [progress, setProgress] = useState<'going' | 'done'>('going');
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const preview = finishSessionPatch(session, {
    endedAt,
    pausedAt,
    ...(session.source === 'pomodoro' && pomodoro ? { pomodoro } : {}),
  });
  const time = formatSpent(preview.active_seconds, t);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        void onSave(
          session,
          {
            endedAt,
            activityTypeId: typeId,
            note: note.trim() === '' ? null : note.trim(),
            focusRating: rating === null ? null : Number(rating),
          },
          canComplete && progress === 'done',
        ).finally(() => setBusy(false));
      }}
    >
      <SheetTitle>{t('focus.timer.finishTitle', { time })}</SheetTitle>
      <SheetDescription className={cardTitle ? '' : 'sr-only'}>
        {cardTitle
          ? t('focus.timer.forCard', { title: cardTitle })
          : t('focus.timer.finishExplain')}
      </SheetDescription>
      {canComplete ? (
        <ChoiceGroup<'going' | 'done'>
          name="task-progress"
          legend={t('focus.timer.taskDone.ask')}
          value={progress}
          onChange={setProgress}
          options={[
            { value: 'going', labelKey: 'focus.timer.taskDone.no' },
            { value: 'done', labelKey: 'focus.timer.taskDone.yes' },
          ]}
          className="*:flex-1 *:justify-center"
        />
      ) : null}
      <TextAreaField
        label={t(cardTitle ? 'focus.timer.note' : 'focus.log.wasLabel')}
        placeholder={cardTitle ? undefined : t('focus.log.whatPlaceholder')}
        value={note}
        maxLength={1000}
        onChange={(e) => setNote(e.target.value)}
      />
      <SelectField label={t('focus.timer.type')} value={typeId} onChange={setTypeId}>
        {typeChoices(types ?? [], session.activity_type_id).map((type) => (
          <option key={type.id} value={type.id}>
            {type.name}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-col gap-2">
        <ChoiceGroup<Rating>
          name="focus-rating"
          legend={t('focus.timer.rating')}
          value={rating}
          onChange={setRating}
          onClear={() => setRating(null)}
          options={RATINGS.map((r) => ({ value: r, label: r }))}
          className="*:flex-1 *:justify-center *:px-0 sm:*:max-w-16"
        />
        <p className="text-sm text-muted-foreground">{t('focus.timer.ratingHint')}</p>
      </div>
      <SheetActions
        danger={
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirmDiscard(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.timer.discard')}
          </Button>
        }
      >
        <Button type="button" variant="outline" onClick={onClose}>
          {t('focus.timer.keepGoing')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('focus.save')}
        </Button>
      </SheetActions>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title={t('focus.timer.discardTitle')}
        description={t('focus.timer.discardBody', { time })}
        confirmLabel={t('focus.timer.discard')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={() => void onDiscard(session)}
      />
    </form>
  );
}
