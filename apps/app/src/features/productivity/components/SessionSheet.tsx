import {
  editSessionPatch,
  type DayOptions,
  type RowOf,
  type SessionEditError,
} from '@lazy-breaker/core';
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
import { SheetActions } from '@/shared/SheetActions';
import { typeChoices, useAllCards, useAllTypes } from '../lib/hooks';
import { clockParts, draftTimes, type LogDraft } from '../lib/log-draft';
import { formatSpent } from '../lib/spent';
import { LogFields } from './LogFields';

type Session = RowOf<'activity_sessions'>;

export type SessionPatch = Partial<
  Pick<
    Session,
    'activity_type_id' | 'note' | 'started_at' | 'ended_at' | 'paused_seconds' | 'active_seconds'
  >
>;

interface SessionSheetProps {
  options: DayOptions;
  onClose: () => void;
  onSave: (session: Session, patch: SessionPatch) => Promise<void>;
  onDelete: (session: Session) => Promise<void>;
}

/**
 * Ubah catatan waktu (About #86): isinya, jenis, tanggal, jam mulai dan selesai. Yang masih berjalan
 * hanya bisa diubah isi dan jenisnya (jamnya milik timer).
 */
export function SessionSheet({
  session,
  ...props
}: SessionSheetProps & { session: Session | null }) {
  const { t } = useTranslation();
  const card = useAllCards()?.find((c) => c.id === session?.card_id);
  return (
    <Sheet open={session !== null} onOpenChange={(o) => (o ? undefined : props.onClose())}>
      <SheetContent desktop="right">
        <SheetTitle>{t('focus.log.editTitle')}</SheetTitle>
        <SheetDescription className={card ? undefined : 'sr-only'}>
          {card ? t('focus.timer.forCard', { title: card.title }) : t('focus.log.wasLabel')}
        </SheetDescription>
        {session ? (
          <SessionForm key={session.id} session={session} hasCard={Boolean(card)} {...props} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function SessionForm({
  session,
  hasCard,
  options,
  onClose,
  onSave,
  onDelete,
}: SessionSheetProps & { session: Session; hasCard: boolean }) {
  const { t } = useTranslation();
  const types = useAllTypes();
  const running = session.ended_at === null;
  const [before] = useState<LogDraft>(() => {
    const start = clockParts(session.started_at, options.timeZone);
    return {
      note: session.note ?? '',
      typeId: session.activity_type_id,
      day: start.day,
      start: start.clock,
      end: clockParts(session.ended_at, options.timeZone).clock,
    };
  });
  const [draft, setDraft] = useState(before);
  const [error, setError] = useState<SessionEditError | 'invalid' | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const moved =
    !running &&
    (draft.day !== before.day || draft.start !== before.start || draft.end !== before.end);
  const times = moved ? draftTimes(draft, options.timeZone) : null;
  const edit = times ? editSessionPatch(session, { ...times, now: new Date() }) : null;
  const seconds = moved ? (edit?.ok ? edit.patch.active_seconds : null) : session.active_seconds;

  const submit = () => {
    if (moved && !edit?.ok) {
      setError(edit ? edit.error : 'invalid');
      return;
    }
    setBusy(true);
    void onSave(session, {
      activity_type_id: draft.typeId,
      note: draft.note.trim() || null,
      ...(edit?.ok ? edit.patch : {}),
    }).finally(() => setBusy(false));
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <LogFields
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          setError(null);
        }}
        types={typeChoices(types ?? [], session.activity_type_id)}
        label={t(hasCard ? 'focus.timer.note' : 'focus.log.wasLabel')}
        length={seconds === null ? null : t('focus.log.worked', { time: formatSpent(seconds, t) })}
        error={error ? t(`focus.log.errors.${error}`) : null}
        running={running}
      />
      <SheetActions
        danger={
          running ? null : (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('focus.log.delete')}
            </Button>
          )
        }
      >
        <Button type="button" variant="outline" onClick={onClose}>
          {t('focus.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('focus.save')}
        </Button>
      </SheetActions>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('focus.log.deleteTitle')}
        description={t('focus.log.deleteBody')}
        confirmLabel={t('focus.log.delete')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={() => void onDelete(session)}
      />
    </form>
  );
}
