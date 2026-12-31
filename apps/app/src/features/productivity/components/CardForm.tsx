import type { DayOptions, RowOf } from '@lazy-breaker/core';
import type { UpdatePatch } from '@lazy-breaker/db';
import { Button, cn, ConfirmDialog, TextField } from '@lazy-breaker/ui';
import { CalendarDays, Columns3, Flag, Play, Trash2, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Fold } from '@/shared/Fold';
import { PictureHead } from '@/shared/PictureHead';
import { TentPicture } from '@/shared/pictures/TentPicture';
import { ROW_DATE_CLASS, ROW_SELECT_CLASS, SelectField } from '@/shared/SelectField';
import { SelectRow, SettingRow } from '@/shared/SettingRows';
import { useMediaQuery } from '@/shared/use-media-query';
import { useFocusError } from '@/shared/use-focus-error';
import {
  cardDraft,
  cardErrors,
  cardPatch,
  type CardDraft,
  type CardError,
} from '../lib/card-draft';
import { formatDate } from '../lib/format';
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

const PRIORITIES = ['3', '2', '1'] as const;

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
  place,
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
  /** Nama papannya, di atas judul. */
  place: ReactNode;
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
  const wide = useMediaQuery('(min-width: 1024px)');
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

  // Di PC di puncak kolom kanan, di HP di bilah bawah supaya terjangkau jempol.
  const start =
    readOnly || running || card.completed_at ? null : (
      <Button
        type="button"
        variant={wide ? 'default' : 'outline'}
        aria-label={t('focus.timer.startCard', { title: card.title })}
        onClick={() => onStart(draft.activityTypeId || null)}
      >
        <Play aria-hidden="true" strokeWidth={1.75} />
        {t('focus.timer.startFree')}
      </Button>
    );

  return (
    <form ref={form} onSubmit={submit} className="flex grow flex-col gap-6">
      {readOnly ? (
        <p role="note" className="rounded-md bg-secondary px-3.5 py-2.5 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-12">
        <fieldset disabled={readOnly} className="min-w-0 lg:col-span-2">
          <PictureHead
            as="div"
            picture={<TentPicture />}
            above={place}
            title={
              <TitleField
                value={draft.title}
                error={errorOf('title')}
                onChange={(title) => set({ title })}
              />
            }
          />
        </fieldset>

        <div className="flex min-w-0 flex-col gap-7">
          <fieldset disabled={readOnly} className="flex min-w-0 flex-col gap-7">
            <ul className="-mt-3 divide-y border-b">
              <SelectRow
                icon={Columns3}
                label={t('focus.card.column')}
                value={draft.columnId}
                onChange={(columnId) => set({ columnId })}
              >
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.title}
                  </option>
                ))}
              </SelectRow>
              {team ? (
                <SelectRow
                  icon={UserRound}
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
                </SelectRow>
              ) : null}
              <SettingRow
                plain
                icon={CalendarDays}
                label={t('focus.card.due')}
                error={errorOf('due')}
              >
                {({ className, ...field }) => (
                  <span className={cn('flex flex-wrap justify-end', className)}>
                    <input
                      {...field}
                      type="date"
                      value={draft.day}
                      onChange={(e) => set({ day: e.target.value })}
                      className={cn(ROW_SELECT_CLASS, ROW_DATE_CLASS)}
                    />
                    {/* Jamnya baru berarti setelah ada tanggalnya. */}
                    {draft.day || draft.clock ? (
                      <input
                        type="time"
                        aria-label={t('focus.card.dueTime')}
                        value={draft.clock}
                        onChange={(e) => set({ clock: e.target.value })}
                        className={cn(ROW_SELECT_CLASS, ROW_DATE_CLASS, 'max-sm:pr-2')}
                      />
                    ) : null}
                  </span>
                )}
              </SettingRow>
              <SelectRow
                icon={Flag}
                label={t('focus.card.priority')}
                value={draft.priority}
                onChange={(value) => {
                  const priority = PRIORITIES.find((p) => p === value);
                  if (priority) set({ priority });
                }}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {t(`focus.card.priorities.${p}`)}
                  </option>
                ))}
              </SelectRow>
              <CardLabels
                known={knownLabels}
                labels={draft.labels}
                draft={draft.newLabel}
                readOnly={readOnly}
                onChange={(labels) => set({ labels })}
                onDraft={(newLabel) => set({ newLabel })}
              />
            </ul>

            <CardNotes
              value={draft.description}
              readOnly={readOnly}
              onChange={(description) => set({ description })}
            />
          </fieldset>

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

        <div className="flex min-w-0 flex-col gap-7">
          {wide ? start : null}
          {card.completed_at ? (
            <p className="text-sm text-muted-foreground tabular-nums">
              {t('focus.card.completedAt', {
                date: formatDate(card.completed_at, options.timeZone, i18n.language),
              })}
            </p>
          ) : running ? (
            <p className="text-sm text-muted-foreground">{t('focus.log.runningCard')}</p>
          ) : null}
          <CardTime sessions={sessions} timeZone={options.timeZone} />
          <CardAttachments card={card} readOnly={readOnly} />
          {comments}
        </div>
      </div>

      {readOnly ? null : (
        <div className="sticky bottom-0 z-10 -mx-5 mt-auto flex flex-wrap items-center gap-2 border-t bg-popover px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            className="mr-auto -ml-3 px-3 text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            <span className="max-sm:sr-only">{t('focus.card.delete')}</span>
          </Button>
          {wide ? null : start}
          <Button type="submit" className="max-sm:flex-1 sm:min-w-28">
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

/** Judulnya ditulis langsung di kepala lembar; yang panjang tampil utuh tetapi tetap satu paragraf. */
function TitleField({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <>
      <textarea
        id={id}
        rows={1}
        aria-label={t('focus.card.title')}
        value={value}
        maxLength={200}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }}
        className="-mx-1.5 block field-sizing-content w-[calc(100%+0.75rem)] resize-none rounded-md bg-transparent px-1.5 outline-none enabled:hover:bg-secondary/60 focus-visible:bg-transparent focus-visible:ring-2 focus-visible:ring-ring"
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}
