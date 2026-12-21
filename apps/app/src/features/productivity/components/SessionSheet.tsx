import {
  addDays,
  editSessionPatch,
  zonedDateTimeToInstant,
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
  TextField,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toDateTimeInput } from '../lib/format';

type Session = RowOf<'activity_sessions'>;

export type SessionPatch = Partial<
  Pick<
    Session,
    'activity_type_id' | 'note' | 'started_at' | 'ended_at' | 'paused_seconds' | 'active_seconds'
  >
>;

/**
 * Ubah sesi dari catatan waktu (About #86): jenis, catatan, tanggal, jam mulai & selesai.
 * Sesi yang masih berjalan hanya bisa diubah jenis & catatannya (jamnya milik timer).
 */
export function SessionSheet({
  session,
  types,
  options,
  cardTitle,
  onClose,
  onSave,
  onDelete,
}: {
  session: Session | null;
  types: RowOf<'activity_types'>[];
  options: DayOptions;
  cardTitle: string | null;
  onClose: () => void;
  onSave: (session: Session, patch: SessionPatch) => Promise<void>;
  onDelete: (session: Session) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={session !== null} onOpenChange={(o) => (o ? undefined : onClose())}>
      <SheetContent className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <SheetTitle>{t('focus.log.editTitle')}</SheetTitle>
        <SheetDescription>
          {cardTitle ? t('focus.timer.forCard', { title: cardTitle }) : t('focus.log.editHint')}
        </SheetDescription>
        {session ? (
          <SessionForm
            key={session.id}
            session={session}
            types={types}
            options={options}
            onClose={onClose}
            onSave={onSave}
            onDelete={onDelete}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

type FormError = SessionEditError | 'invalid';

function SessionForm({
  session,
  types,
  options,
  onClose,
  onSave,
  onDelete,
}: {
  session: Session;
  types: RowOf<'activity_types'>[];
  options: DayOptions;
  onClose: () => void;
  onSave: (session: Session, patch: SessionPatch) => Promise<void>;
  onDelete: (session: Session) => Promise<void>;
}) {
  const { t } = useTranslation();
  const running = session.ended_at === null;
  const [startDay = '', startClock = ''] = toDateTimeInput(
    session.started_at,
    options.timeZone,
  ).split('T');
  const [, endClockInit = ''] = toDateTimeInput(session.ended_at, options.timeZone).split('T');
  const [typeId, setTypeId] = useState(session.activity_type_id);
  const [note, setNote] = useState(session.note ?? '');
  const [day, setDay] = useState(startDay);
  const [start, setStart] = useState(startClock);
  const [end, setEnd] = useState(endClockInit);
  const [error, setError] = useState<FormError | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = () => {
    const base: SessionPatch = {
      activity_type_id: typeId,
      note: note.trim() === '' ? null : note.trim(),
    };
    let patch = base;
    const timesChanged =
      !running && (day !== startDay || start !== startClock || end !== endClockInit);
    if (timesChanged) {
      let startedAt: Date;
      let endedAt: Date;
      try {
        startedAt = zonedDateTimeToInstant(day, start, options.timeZone);
        // Jam selesai lebih awal dari jam mulai = melewati tengah malam (besoknya).
        endedAt = zonedDateTimeToInstant(
          end < start ? addDays(day, 1) : day,
          end,
          options.timeZone,
        );
      } catch {
        setError('invalid');
        return;
      }
      const result = editSessionPatch(session, { startedAt, endedAt, now: new Date() });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      patch = { ...base, ...result.patch };
    }
    setError(null);
    setBusy(true);
    void onSave(session, patch).finally(() => setBusy(false));
  };

  return (
    <form
      className="flex flex-col gap-4 py-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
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
        {t('focus.log.whatLabel')}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1000}
          className="rounded-md border border-input bg-card p-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        />
      </label>
      {running ? (
        <p className="text-sm text-muted-foreground">{t('focus.log.runningHint')}</p>
      ) : (
        // Tanggal satu baris penuh: di HP tiga kolom memotong "12/07/2026" dan "02:16 PM".
        <div className="grid grid-cols-2 gap-3">
          <TextField
            className="col-span-2"
            label={t('focus.manual.date')}
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <TextField
            label={t('focus.manual.start')}
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
          <TextField
            label={t('focus.log.end')}
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
      )}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`focus.log.errors.${error}`)}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-between gap-2">
        {running ? (
          <span />
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.log.delete')}
          </Button>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('focus.cancel')}
          </Button>
          <Button type="submit" disabled={busy || !typeId}>
            {t('focus.save')}
          </Button>
        </div>
      </div>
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
