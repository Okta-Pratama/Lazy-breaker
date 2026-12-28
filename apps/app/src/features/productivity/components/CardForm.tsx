import { sessionSeconds, type DayOptions, type RowOf } from '@lazy-breaker/core';
import type { UpdatePatch } from '@lazy-breaker/db';
import { Button, ConfirmDialog, TextField } from '@lazy-breaker/ui';
import { Play, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Fold } from '@/shared/Fold';
import { SelectField } from '@/shared/SelectField';
import { TextAreaField } from '@/shared/TextAreaField';
import { useFocusError } from '@/shared/use-focus-error';
import {
  cardDraft,
  cardErrors,
  cardPatch,
  type CardDraft,
  type CardError,
} from '../lib/card-draft';
import { formatDate } from '../lib/format';
import { formatSpent } from '../lib/spent';
import { CardAttachments } from './CardAttachments';
import { CardChecklists } from './CardChecklists';
import { CardDesign } from './CardDesign';
import { CardLabels } from './CardLabels';
import { CardNotes } from './CardNotes';
import { CardTime } from './CardTime';

type Card = RowOf<'cards'>;

export interface CardTeam {
  /** Anggota aktif yang bisa ditugaskan (diri sendiri bernama "Saya"). */
  members: { userId: string; name: string }[];
  /** Pembaca: hanya bisa melihat dan berkomentar. */
  readOnly: boolean;
}

/**
 * Isian satu tugas: yang paling sering diubah di atas, yang jarang dipakai terlipat. Apa pun cara
 * lembarnya ditutup, perubahannya tersimpan dan bisa diurungkan; menutup lembar setelah mencentang
 * dua butir tidak boleh membuang keduanya.
 */
export function CardForm({
  card,
  columns,
  knownLabels,
  types,
  books,
  whiteboards,
  options,
  sessions,
  running,
  team,
  comments,
  onSave,
  onClose,
  onStart,
  onDelete,
}: {
  card: Card;
  columns: RowOf<'board_columns'>[];
  knownLabels: string[];
  types: RowOf<'activity_types'>[];
  books: Pick<RowOf<'books'>, 'id' | 'title'>[];
  whiteboards: Pick<RowOf<'whiteboards'>, 'id' | 'title'>[];
  options: DayOptions;
  sessions: RowOf<'activity_sessions'>[];
  /** Timernya sedang berjalan untuk tugas ini. */
  running: boolean;
  /** `null` = di Ruang Pribadi. */
  team: CardTeam | null;
  comments: ReactNode;
  onSave: (card: Card, patch: UpdatePatch<'cards'>, columnId: string) => Promise<void>;
  onClose: () => void;
  /** Dengan jenis yang sedang terpilih di sini, walau belum tersimpan. */
  onStart: (activityTypeId: string | null) => void;
  onDelete: () => Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  const [before] = useState(() => cardDraft(card, options.timeZone));
  const [draft, setDraft] = useState(before);
  const [errors, setErrors] = useState<CardError[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [more, setMore] = useState(
    Boolean(
      before.estimate || before.activityTypeId || before.bookId || before.design.whiteboardId,
    ),
  );
  const form = useFocusError(errors);
  const readOnly = team?.readOnly ?? false;
  const set = (patch: Partial<CardDraft>) => setDraft((value) => ({ ...value, ...patch }));
  const errorOf = (field: CardError) =>
    errors.includes(field) ? t(`focus.card.errors.${field}`) : null;

  const save = () => {
    if (readOnly) return;
    onSave(card, cardPatch(before, draft, options.timeZone, new Date()), draft.columnId).catch(
      (error: unknown) => console.error('Tugas gagal disimpan', error),
    );
  };
  // Dipasang ulang tiap kali tampil, dijalankan sekali saat lembarnya hilang.
  const saveOnLeave = useRef<(() => void) | null>(null);
  const deleted = useRef(false);
  useEffect(() => {
    saveOnLeave.current = save;
  });
  useEffect(
    () => () => {
      if (!deleted.current) saveOnLeave.current?.();
    },
    [],
  );

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const found = cardErrors(draft);
    setErrors(found);
    if (found.length === 0) onClose();
  };

  const spent = sessions.reduce((sum, s) => sum + sessionSeconds(s, new Date()), 0);

  return (
    <form ref={form} onSubmit={submit} className="flex grow flex-col gap-6">
      {readOnly ? (
        <p role="note" className="rounded-md bg-secondary px-3.5 py-2.5 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <fieldset disabled={readOnly} className="min-w-0">
          <div className="flex flex-col gap-4">
            <TextAreaField
              label={t('focus.card.title')}
              rows={1}
              value={draft.title}
              maxLength={200}
              error={errorOf('title')}
              // Judul panjang tampil utuh, tetapi tetap satu paragraf.
              onChange={(e) => set({ title: e.target.value.replace(/\n/g, ' ') })}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }}
            />
          </div>
        </fieldset>

        {/* Kolom kanan di PC: timer di atas, riwayat dan komentar di bawahnya. Di HP timernya tetap
            tepat di bawah judul. */}
        <div className="lg:col-start-2 lg:row-start-1 lg:self-end">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground tabular-nums empty:hidden">
            {card.completed_at ? (
              <p>
                {t('focus.card.completedAt', {
                  date: formatDate(card.completed_at, options.timeZone, i18n.language),
                })}
              </p>
            ) : running ? (
              <p>{t('focus.log.runningCard')}</p>
            ) : readOnly ? null : (
              <Button
                type="button"
                variant="outline"
                className="text-foreground"
                aria-label={t('focus.timer.startCard', { title: card.title })}
                onClick={() => onStart(draft.activityTypeId || null)}
              >
                <Play aria-hidden="true" strokeWidth={1.75} />
                {t('focus.timer.startFree')}
              </Button>
            )}
            {spent >= 60 ? (
              <p>{t('focus.log.boardTime', { time: formatSpent(spent, t) })}</p>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <fieldset disabled={readOnly} className="flex min-w-0 flex-col gap-6">
            <div className="grid items-start gap-4 min-[360px]:grid-cols-2 lg:grid-cols-4">
              <SelectField
                label={t('focus.card.column')}
                className={team ? undefined : 'min-[360px]:col-span-2'}
                value={draft.columnId}
                onChange={(columnId) => set({ columnId })}
              >
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.title}
                  </option>
                ))}
              </SelectField>
              {team ? (
                <SelectField
                  label={t('spaces.assignee.label')}
                  value={draft.assigneeId}
                  onChange={(assigneeId) => set({ assigneeId })}
                >
                  <option value="">{t('spaces.assignee.none')}</option>
                  {team.members.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.name}
                    </option>
                  ))}
                </SelectField>
              ) : null}
              <TextField
                label={t('focus.card.due')}
                type="date"
                value={draft.day}
                error={errorOf('due')}
                onChange={(e) => set({ day: e.target.value })}
              />
              <TextField
                label={t('focus.card.dueTime')}
                type="time"
                value={draft.clock}
                onChange={(e) => set({ clock: e.target.value })}
              />
            </div>

            <ChoiceGroup
              name={`priority-${card.id}`}
              legend={t('focus.card.priority')}
              value={draft.priority}
              onChange={(priority) => set({ priority })}
              options={(['3', '2', '1'] as const).map((p) => ({
                value: p,
                labelKey: `focus.card.priorities.${p}`,
              }))}
            />

            <CardLabels
              known={knownLabels}
              labels={draft.labels}
              draft={draft.newLabel}
              onChange={(labels) => set({ labels })}
              onDraft={(newLabel) => set({ newLabel })}
            />

            <CardNotes
              value={draft.description}
              readOnly={readOnly}
              onChange={(description) => set({ description })}
            />
          </fieldset>

          <CardAttachments card={card} readOnly={readOnly} />

          <fieldset disabled={readOnly} className="min-w-0">
            <CardChecklists
              lists={draft.checklists}
              drafts={draft.newItems}
              readOnly={readOnly}
              onChange={(checklists) => set({ checklists })}
              onDrafts={(newItems) => set({ newItems })}
            />
          </fieldset>

          <div className="border-y">
            <Fold
              open={more}
              controls={`more-${card.id}`}
              onToggle={() => setMore((open) => !open)}
              className="text-foreground"
            >
              {t('focus.card.more')}
            </Fold>
            <fieldset
              id={`more-${card.id}`}
              disabled={readOnly}
              hidden={!more}
              className="flex flex-col gap-6 pt-2 pb-6 [&[hidden]]:hidden"
            >
              <CardDesign
                whiteboards={whiteboards}
                whiteboardId={draft.design.whiteboardId}
                frameId={draft.design.frameId}
                readOnly={readOnly}
                onChange={(pick) => set({ design: pick ?? { whiteboardId: null, frameId: null } })}
              />
              <SelectField
                label={t('focus.card.book')}
                value={draft.bookId}
                onChange={(bookId) => set({ bookId })}
              >
                <option value="">{t('focus.card.none')}</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title}
                  </option>
                ))}
              </SelectField>
              <div className="grid items-start gap-4 min-[360px]:grid-cols-2">
                <TextField
                  label={t('focus.card.estimate')}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="30"
                  value={draft.estimate}
                  error={errorOf('estimate')}
                  onChange={(e) => set({ estimate: e.target.value })}
                />
                <SelectField
                  label={t('focus.card.activityType')}
                  value={draft.activityTypeId}
                  onChange={(activityTypeId) => set({ activityTypeId })}
                >
                  <option value="">{t('focus.card.askType')}</option>
                  {types.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </SelectField>
              </div>
            </fieldset>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-2">
          <CardTime sessions={sessions} timeZone={options.timeZone} />
          {comments}
        </div>
      </div>

      {readOnly ? null : (
        <div className="sticky bottom-0 z-10 -mx-5 mt-auto flex items-center justify-between gap-4 border-t bg-popover px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            className="-ml-4 text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.card.delete')}
          </Button>
          <Button type="submit" className="min-w-28">
            {t('focus.save')}
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('focus.card.deleteConfirmTitle')}
        description={t('focus.card.deleteConfirmBody')}
        confirmLabel={t('focus.card.delete')}
        cancelLabel={t('focus.cancel')}
        destructive
        onConfirm={() => {
          deleted.current = true;
          void onDelete();
        }}
      />
    </form>
  );
}
