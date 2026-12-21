import {
  newId,
  parseChecklist,
  sessionSeconds,
  type ChecklistItem,
  type DayOptions,
  type RowOf,
} from '@lazy-breaker/core';
import type { UpdatePatch } from '@lazy-breaker/db';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { PenLine, Trash2, X } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Markdown from 'react-markdown';
import { CardComments } from '@/features/spaces';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatDate, fromDateTimeInput, parseLabels, toDateTimeInput } from '../lib/format';
import { formatSpent } from '../lib/spent';

type Card = RowOf<'cards'>;

export interface CardSheetProps {
  card: Card | null;
  columns: RowOf<'board_columns'>[];
  activityTypes: RowOf<'activity_types'>[];
  books: Pick<RowOf<'books'>, 'id' | 'title'>[];
  /** Whiteboard di ruang yang sama, untuk tautan kartu ↔ whiteboard (06 §8). */
  whiteboards: Pick<RowOf<'whiteboards'>, 'id' | 'title'>[];
  options: DayOptions;
  /** Sesi kartu ini (riwayat waktu). */
  sessions: RowOf<'activity_sessions'>[];
  onClose: () => void;
  onSave: (card: Card, patch: UpdatePatch<'cards'>, toColumnId: string) => Promise<void>;
  onDelete: (card: Card) => Promise<void>;
  /** Kartu di ruang tim: penugasan, komentar, dan mode Pembaca (11 §4). */
  team?: CardTeam;
}

export interface CardTeam {
  spaceId: string;
  /** Anggota aktif yang bisa ditugaskan (diri sendiri bernama "Saya"). */
  members: { userId: string; name: string }[];
  /** Pembaca: detail kartu hanya bisa dilihat & dikomentari. */
  readOnly: boolean;
}

/** Detail kartu sebagai sheet; `key` = id kartu supaya formulir diisi ulang saat kartu berganti. */
export function CardSheet(props: CardSheetProps) {
  const { card, onClose } = props;
  const { t } = useTranslation();
  return (
    <Sheet open={card !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))] sm:w-[30rem] sm:max-w-[30rem]"
      >
        <div className="flex items-center justify-between">
          <SheetTitle>{t('focus.card.details')}</SheetTitle>
          <Button variant="ghost" size="icon" aria-label={t('common.back')} onClick={onClose}>
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
        <SheetDescription className="sr-only">{card?.title}</SheetDescription>
        {card ? <CardForm key={card.id} {...props} card={card} /> : null}
        {card && props.team ? (
          <CardComments key={`c-${card.id}`} cardId={card.id} spaceId={props.team.spaceId} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const selectClass =
  'h-11 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm';

function CardForm({
  card,
  columns,
  activityTypes,
  books,
  whiteboards,
  options,
  sessions,
  onClose,
  onSave,
  onDelete,
  team,
}: CardSheetProps & { card: Card }) {
  const { t, i18n } = useTranslation();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? '');
  const [preview, setPreview] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(() => parseChecklist(card.checklist));
  const [newItem, setNewItem] = useState('');
  const [labels, setLabels] = useState(card.labels.join(', '));
  const [priority, setPriority] = useState(String(card.priority) as '1' | '2' | '3');
  const [due, setDue] = useState(toDateTimeInput(card.due_at, options.timeZone));
  const [estimate, setEstimate] = useState(
    card.estimate_minutes ? String(card.estimate_minutes) : '',
  );
  const [activityTypeId, setActivityTypeId] = useState(card.activity_type_id ?? '');
  const [bookId, setBookId] = useState(card.linked_book_id ?? '');
  const [whiteboardId, setWhiteboardId] = useState(card.linked_whiteboard_id ?? '');
  const [columnId, setColumnId] = useState(card.column_id);
  const [assigneeId, setAssigneeId] = useState(card.assignee_id ?? '');
  const readOnly = team?.readOnly ?? false;
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const addItem = () => {
    const text = newItem.trim().slice(0, 200);
    if (!text) return;
    setChecklist((list) => [...list, { id: newId(Date.now()), text, done: false }]);
    setNewItem('');
  };

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const found: string[] = [];
    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > 200) found.push('title');
    const estimateValue = estimate.trim() === '' ? null : Number(estimate);
    if (estimateValue !== null && (!Number.isInteger(estimateValue) || estimateValue <= 0)) {
      found.push('estimate');
    }
    const dueAt = fromDateTimeInput(due, options.timeZone);
    if (dueAt === undefined) found.push('due');
    setErrors(found);
    if (found.length > 0) return;
    setSaving(true);
    try {
      await onSave(
        card,
        {
          title: cleanTitle,
          description: description.trim() === '' ? null : description,
          checklist,
          labels: parseLabels(labels),
          priority: Number(priority),
          due_at: dueAt ?? null,
          estimate_minutes: estimateValue,
          activity_type_id: activityTypeId || null,
          linked_book_id: bookId || null,
          linked_whiteboard_id: whiteboardId || null,
          ...(team ? { assignee_id: assigneeId || null } : {}),
        },
        columnId,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 pb-4">
      <TextField
        label={t('focus.card.title')}
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.includes('title') ? t('focus.card.errors.title') : null}
      />

      {card.completed_at ? (
        <p className="text-sm text-muted-foreground">
          {t('focus.card.completedAt', {
            date: formatDate(card.completed_at, options.timeZone, i18n.language),
          })}
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium" id={`desc-${card.id}`}>
            {t('focus.card.description')}
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
            {preview ? t('focus.card.edit') : t('focus.card.preview')}
          </Button>
        </div>
        {preview ? (
          <div className="prose-sm min-h-24 rounded-md border p-3 text-sm [&_a]:text-primary [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
            {description.trim() ? (
              <Markdown
                skipHtml
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                  img: () => null,
                }}
              >
                {description}
              </Markdown>
            ) : (
              <p className="text-muted-foreground">{t('focus.card.noDescription')}</p>
            )}
          </div>
        ) : (
          <>
            <textarea
              aria-labelledby={`desc-${card.id}`}
              aria-describedby={`desc-hint-${card.id}`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="rounded-md border border-input bg-card p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
            />
            <p id={`desc-hint-${card.id}`} className="text-xs text-muted-foreground">
              {t('focus.card.descriptionHint')}
            </p>
          </>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{t('focus.card.checklist')}</legend>
        <ul className="flex flex-col">
          {checklist.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={item.done}
                  onChange={(e) =>
                    setChecklist((list) =>
                      list.map((i) => (i.id === item.id ? { ...i, done: e.target.checked } : i)),
                    )
                  }
                />
                <span className={item.done ? 'text-muted-foreground line-through' : undefined}>
                  {item.text}
                </span>
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('focus.card.checklistRemove', { text: item.text })}
                onClick={() => setChecklist((list) => list.filter((i) => i.id !== item.id))}
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input
            aria-label={t('focus.card.checklistItem')}
            value={newItem}
            maxLength={200}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addItem();
              }
            }}
            className={`${selectClass} min-w-0 flex-1`}
          />
          <Button type="button" variant="secondary" onClick={addItem}>
            {t('focus.card.checklistAdd')}
          </Button>
        </div>
      </fieldset>

      <TextField
        label={t('focus.card.labels')}
        hint={t('focus.card.labelsHint')}
        value={labels}
        onChange={(e) => setLabels(e.target.value)}
      />

      <ChoiceGroup
        name={`priority-${card.id}`}
        legend={t('focus.card.priority')}
        value={priority}
        onChange={setPriority}
        options={(['3', '2', '1'] as const).map((p) => ({
          value: p,
          labelKey: `focus.card.priorities.${p}`,
        }))}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('focus.card.due')}
          type="datetime-local"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          error={errors.includes('due') ? t('focus.card.errors.due') : null}
        />
        <TextField
          label={t('focus.card.estimate')}
          type="number"
          inputMode="numeric"
          min={1}
          value={estimate}
          onChange={(e) => setEstimate(e.target.value)}
          error={errors.includes('estimate') ? t('focus.card.errors.estimate') : null}
        />
      </div>

      {team ? (
        <SelectField label={t('spaces.assignee.label')} value={assigneeId} onChange={setAssigneeId}>
          <option value="">{t('spaces.assignee.none')}</option>
          {team.members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.name}
            </option>
          ))}
        </SelectField>
      ) : null}
      <SelectField label={t('focus.card.column')} value={columnId} onChange={setColumnId}>
        {columns.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('focus.card.activityType')}
        value={activityTypeId}
        onChange={setActivityTypeId}
      >
        <option value="">{t('focus.card.none')}</option>
        {activityTypes.map((type) => (
          <option key={type.id} value={type.id}>
            {type.name}
          </option>
        ))}
      </SelectField>
      <SelectField label={t('focus.card.book')} value={bookId} onChange={setBookId}>
        <option value="">{t('focus.card.none')}</option>
        {books.map((book) => (
          <option key={book.id} value={book.id}>
            {book.title}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t('focus.card.whiteboard')}
        value={whiteboardId}
        onChange={setWhiteboardId}
      >
        <option value="">{t('focus.card.none')}</option>
        {whiteboards.map((board) => (
          <option key={board.id} value={board.id}>
            {board.title}
          </option>
        ))}
      </SelectField>
      {whiteboardId && whiteboards.some((b) => b.id === whiteboardId) ? (
        <Link
          to={`/workspace/${whiteboardId}`}
          className="inline-flex items-center gap-2 self-start rounded-md text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PenLine aria-hidden="true" strokeWidth={1.75} className="size-4" />
          {t('focus.card.openWhiteboard')}
        </Link>
      ) : null}

      <CardTimeHistory sessions={sessions} types={activityTypes} timeZone={options.timeZone} />

      {readOnly ? (
        <p role="note" className="rounded-md bg-secondary px-3 py-2 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : (
        <div className="flex flex-wrap justify-between gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('focus.card.delete')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? t('focus.saving') : t('focus.save')}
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
          void onDelete(card).then(onClose);
        }}
      />
    </form>
  );
}

/** Riwayat waktu kartu (baca saja; diubah lewat Catatan waktu). */
function CardTimeHistory({
  sessions,
  types,
  timeZone,
}: {
  sessions: RowOf<'activity_sessions'>[];
  types: RowOf<'activity_types'>[];
  timeZone: string;
}) {
  const { t, i18n } = useTranslation();
  const now = new Date();
  const sorted = [...sessions].sort((a, b) => b.started_at.localeCompare(a.started_at));
  const total = sorted.reduce((sum, s) => sum + sessionSeconds(s, now), 0);
  const when = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(iso));
  return (
    <section aria-labelledby="card-time-history" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="card-time-history" className="text-sm font-medium">
          {t('focus.log.cardHistory')}
        </h3>
        {total >= 60 ? (
          <span className="text-sm tabular-nums text-muted-foreground">
            {t('focus.log.dayTotal', { time: formatSpent(total, t) })}
          </span>
        ) : null}
      </div>
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('focus.log.cardHistoryEmpty')}</p>
      ) : (
        <ul className="divide-y rounded-md border text-sm">
          {sorted.slice(0, 20).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="min-w-0 truncate">
                {when(s.started_at)}
                <span className="text-muted-foreground">
                  {' · '}
                  {types.find((x) => x.id === s.activity_type_id)?.name}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">
                {s.ended_at === null
                  ? t('focus.log.runningCard')
                  : formatSpent(sessionSeconds(s, now), t)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${selectClass} font-normal`}
      >
        {children}
      </select>
    </label>
  );
}
