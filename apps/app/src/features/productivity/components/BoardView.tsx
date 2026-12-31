import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DayOptions, RowOf } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { GripVertical, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState, type ReactNode, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Fold } from '@/shared/Fold';
import { SelectField } from '@/shared/SelectField';
import { useMediaQuery } from '@/shared/use-media-query';
import { formatSpent } from '../lib/spent';
import { CardFilesContext, useSpaceCardFiles } from '../lib/card-files';
import { AddColumn } from './AddColumn';
import { CardTile } from './CardTile';
import { COLUMN_CLASS, COLUMN_LIST_CLASS } from './column-class';

type Card = RowOf<'cards'>;
type Column = RowOf<'board_columns'>;
type Containers = Record<string, string[]>;

export interface BoardViewProps {
  columns: Column[];
  /** Kartu yang ditampilkan (sudah disaring), urut posisi. */
  cards: Card[];
  /** Jumlah semua kartu per kolom (untuk batasnya), tidak terpengaruh saringan. */
  totals: Record<string, number>;
  now: Date;
  options: DayOptions;
  /** Sedang disaring: geser kartu dimatikan agar indeks tidak salah hitung. */
  cardDragDisabled: boolean;
  onOpenCard: (card: Card) => void;
  /** Kolom tujuan lingkaran di kartu; `undefined` = kartunya tanpa lingkaran. */
  toggleTarget: (card: Card) => Column | undefined;
  onToggleCard: (card: Card, target: Column) => void;
  onStartCard: (card: Card) => void;
  onOpenColumn: (column: Column) => void;
  onAddColumn: (title: string) => Promise<void>;
  /** Kolom yang bukan milik papan ini; di HP duduk sebelum kolom selesai. */
  extra?: ReactNode;
  onAddCard: (column: Column, title: string, assigneeId: string | null) => Promise<void>;
  onMoveCard: (card: Card, toColumn: Column, toIndex: number) => Promise<void>;
  onMoveColumn: (column: Column, toIndex: number) => Promise<void>;
  /** Total waktu kerja per kartu (catatan waktu). */
  cardSeconds: Map<string, number>;
  /** Kartu yang timernya sedang berjalan. */
  runningCardId: string | null;
  /** Papan tim: pilihan siapa yang mengerjakan tugas baru; `null` = papan pribadi. */
  assignees: { userId: string; name: string }[] | null;
  /** Yang sudah terpilih di sana, mis. aku sendiri saat papannya disaring ke tugasku. */
  newAssignee: string | null;
  /** Pembaca di ruang tim: tanpa tambah kartu & pengaturan kolom. */
  readOnly?: boolean;
}

/**
 * Pegangan untuk keyboard. Mouse dan sentuh menggeser dari mana saja, jadi pegangannya baru terlihat
 * saat difokus dan tidak pernah menghalangi yang di bawahnya.
 */
const HANDLE_CLASS =
  'pointer-events-none absolute top-1 right-1 z-20 grid size-9 place-items-center rounded-md border bg-card text-foreground opacity-0 outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring';

// dnd-kit mengetik listener sebagai `Function`; bentuk aslinya handler event React biasa.
type Handlers = Partial<
  Record<'onMouseDown' | 'onTouchStart' | 'onKeyDown', (event: SyntheticEvent) => void>
>;

function groupCards(columns: Column[], cards: Card[]): Containers {
  const out: Containers = Object.fromEntries(columns.map((c) => [c.id, []]));
  for (const card of cards) out[card.column_id]?.push(card.id);
  return out;
}

/** Di HP kolomnya bersusun, jadi daftar yang panjang dilipat supaya kolom berikutnya tidak jauh. */
const SHORT_OPEN = 8;
const SHORT_DONE = 3;

/**
 * Urutan bersusun di HP: yang sedang dikerjakan dulu, lalu kolom pertama, dan yang selesai di bawah
 * (About #273).
 */
function stacked(columns: Column[]): { open: Column[]; done: Column[] } {
  const [first, ...rest] = columns.filter((c) => !c.is_done_column);
  return {
    open: first ? [...rest, first] : [],
    done: columns.filter((c) => c.is_done_column),
  };
}

/**
 * Board ala Trello dengan @dnd-kit: mouse (geser 5px), sentuh (tahan 250 ms supaya gulir tetap
 * jalan), dan keyboard (pegangan + panah). Selama kartu digeser, urutan disimpan di state lokal
 * (`dragItems`) dan baru ditulis ke database saat diletakkan.
 */
export function BoardView(props: BoardViewProps) {
  const { columns, cards, now, options } = props;
  const { t } = useTranslation();
  const wide = useMediaQuery('(min-width: 640px)');
  const files = useSpaceCardFiles(columns[0]?.space_id);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const [dragItems, setDragItems] = useState<Containers | null>(null);

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const columnById = useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  const items = useMemo(() => dragItems ?? groupCards(columns, cards), [dragItems, columns, cards]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const containerOf = (id: UniqueIdentifier): string | undefined => {
    const key = String(id);
    if (key in items) return key;
    return Object.keys(items).find((col) => items[col]?.includes(key));
  };

  const titleOf = (id: UniqueIdentifier | undefined): string => {
    if (id === undefined) return '';
    const key = String(id);
    return cardById.get(key)?.title ?? columnById.get(key)?.title ?? '';
  };

  const collision: CollisionDetection = (args) => {
    if (columnById.has(String(args.active.id))) {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter((d) => columnById.has(String(d.id))),
      });
    }
    return closestCorners(args);
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => t('focus.dnd.picked', { title: titleOf(active.id) }),
    onDragOver: ({ active, over }) =>
      over
        ? t('focus.dnd.over', { title: titleOf(active.id), target: titleOf(over.id) })
        : t('focus.dnd.overNone', { title: titleOf(active.id) }),
    onDragEnd: ({ active }) => t('focus.dnd.dropped', { title: titleOf(active.id) }),
    onDragCancel: ({ active }) => t('focus.dnd.cancelled', { title: titleOf(active.id) }),
  };

  const reset = () => {
    setActiveId(null);
    setDragItems(null);
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(active.id);
    setDragItems(groupCards(columns, cards));
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !cardById.has(String(active.id))) return;
    const from = containerOf(active.id);
    const to = containerOf(over.id);
    if (!from || !to || from === to) return;
    setDragItems((prev) => {
      const current = prev ?? items;
      const target = current[to] ?? [];
      const overIndex = target.indexOf(String(over.id));
      const index = overIndex >= 0 ? overIndex : target.length;
      return {
        ...current,
        [from]: (current[from] ?? []).filter((id) => id !== String(active.id)),
        [to]: [...target.slice(0, index), String(active.id), ...target.slice(index)],
      };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = String(active.id);
    const finalItems = items;
    reset();
    if (!over) return;
    const column = columnById.get(id);
    if (column) {
      const toIndex = columns.findIndex((c) => c.id === String(over.id));
      if (toIndex >= 0) void props.onMoveColumn(column, toIndex);
      return;
    }
    const card = cardById.get(id);
    const containerId = Object.keys(finalItems).find((col) => finalItems[col]?.includes(id));
    const toColumn = containerId ? columnById.get(containerId) : undefined;
    if (!card || !containerId || !toColumn) return;
    let list = finalItems[containerId] ?? [];
    const overIndex = list.indexOf(String(over.id));
    const fromIndex = list.indexOf(id);
    if (overIndex >= 0 && overIndex !== fromIndex) list = arrayMove(list, fromIndex, overIndex);
    void props.onMoveCard(card, toColumn, list.indexOf(id));
  };

  const { open, done } = stacked(columns);
  const column = (item: Column) => (
    <SortableColumn
      key={item.id}
      column={item}
      cardIds={items[item.id] ?? []}
      cardById={cardById}
      stacked={!wide}
      {...props}
    />
  );
  const activeCard = activeId !== null ? cardById.get(String(activeId)) : undefined;
  const activeColumn = activeId !== null ? columnById.get(String(activeId)) : undefined;

  return (
    <CardFilesContext value={files}>
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={reset}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: t('focus.dnd.instructions') },
        }}
      >
        <SortableContext items={columns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
          {/* `relative`: label tersembunyi di kolom yang belum tergeser ikut terpotong, tidak melebarkan halaman. */}
          <div className="relative flex flex-col gap-4 sm:-mx-10 sm:flex-row sm:items-start sm:overflow-x-auto sm:px-10 sm:pb-4 lg:-mx-14 lg:px-14">
            {wide ? props.extra : open.map(column)}
            {wide ? columns.map(column) : props.extra}
            {wide ? null : done.map(column)}
            {props.readOnly ? null : <AddColumn onAdd={props.onAddColumn} />}
          </div>
        </SortableContext>
        <DragOverlay>
          {activeCard ? (
            <CardTile card={activeCard} now={now} options={options} dragging />
          ) : activeColumn ? (
            <div className="w-72 rounded-lg border bg-secondary px-4 py-3 text-base font-semibold shadow-lg">
              {activeColumn.title}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </CardFilesContext>
  );
}

function SortableColumn({
  column,
  cardIds,
  cardById,
  totals,
  now,
  options,
  cardDragDisabled,
  onOpenCard,
  toggleTarget,
  onToggleCard,
  onStartCard,
  onOpenColumn,
  onAddCard,
  cardSeconds,
  runningCardId,
  assignees,
  newAssignee,
  readOnly = false,
  stacked,
}: BoardViewProps & {
  column: Column;
  cardIds: string[];
  cardById: Map<string, Card>;
  stacked: boolean;
}) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const fixed = readOnly || stacked;
  const columnSeconds = cardIds.reduce((sum, id) => sum + (cardSeconds.get(id) ?? 0), 0);
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: 'column' },
    // Bersusun: urutannya bukan urutan papannya. Kolomnya digeser lewat pengaturannya. Kolomnya
    // tetap tempat meletakkan kartu.
    disabled: { draggable: fixed },
  });
  const handlers = (fixed ? {} : (listeners ?? {})) as Handlers;
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const assignee = picked ?? newAssignee ?? '';
  const count = totals[column.id] ?? 0;
  const limit = column.wip_limit;
  const overLimit = limit !== null && count > limit;

  // Yang selesai masuk dari bawah, jadi yang tampil di lipatannya justru yang terakhir.
  const keep = column.is_done_column ? SHORT_DONE : SHORT_OPEN;
  const folded = stacked && !showAll && cardIds.length > keep + 1;
  const shownIds = !folded
    ? cardIds
    : column.is_done_column
      ? cardIds.slice(-keep)
      : cardIds.slice(0, keep);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const title = draft.trim().slice(0, 200);
    if (!title) return;
    await onAddCard(column, title, assignee || null);
    setDraft('');
    setPicked(null);
  };

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={column.title}
      className={cn(COLUMN_CLASS, isDragging && 'opacity-40')}
    >
      <header
        onMouseDown={handlers.onMouseDown}
        onTouchStart={handlers.onTouchStart}
        className={cn('relative px-2 pt-1 pb-1', !fixed && 'cursor-grab')}
      >
        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
            <h2 className="min-w-0 py-2.5 text-base leading-snug font-semibold break-words">
              {column.title}
              {column.is_done_column ? (
                <span className="sr-only">, {t('focus.column.doneBadge')}</span>
              ) : null}
            </h2>
            <span
              className={cn(
                'text-sm text-muted-foreground tabular-nums',
                overLimit && 'font-medium text-destructive',
              )}
            >
              {limit !== null ? `${String(count)}/${String(limit)}` : count}
            </span>
          </div>
          {readOnly ? null : (
            <Button
              variant="ghost"
              size="icon"
              className="-mr-2 text-muted-foreground hover:text-foreground"
              aria-label={t('focus.column.settings', { title: column.title })}
              onClick={() => onOpenColumn(column)}
            >
              <Settings2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Button>
          )}
        </div>
        {overLimit ? (
          <p className="text-xs font-medium text-destructive">
            {t('focus.column.overLimit', { count: limit })}
          </p>
        ) : null}
        {columnSeconds >= 60 ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            {t('focus.log.boardTime', { time: formatSpent(columnSeconds, t) })}
          </p>
        ) : null}
        {fixed ? null : (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            onKeyDown={handlers.onKeyDown}
            aria-label={t('focus.dnd.handleColumn', { title: column.title })}
            className={HANDLE_CLASS}
          >
            <GripVertical aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </header>
      <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
        {/* Tepi bawahnya memudar selama masih ada kartu di bawahnya (T28). */}
        <ul className={cn(COLUMN_LIST_CLASS, 'min-h-12')}>
          {shownIds.map((id) => {
            const card = cardById.get(id);
            if (!card) return null;
            const target = toggleTarget(card);
            return (
              <SortableCard
                key={id}
                card={card}
                now={now}
                options={options}
                disabled={cardDragDisabled}
                spentSeconds={cardSeconds.get(card.id) ?? 0}
                running={runningCardId === card.id}
                onOpen={() => onOpenCard(card)}
                onToggle={target ? () => onToggleCard(card, target) : undefined}
                // Pembaca tidak memakai timer ruang (11 §3.1).
                onStart={readOnly ? undefined : () => onStartCard(card)}
              />
            );
          })}
          {cardIds.length === 0 ? (
            <li className="px-2 py-2 text-sm text-muted-foreground">
              {t(count > 0 ? 'focus.filter.noneHere' : 'focus.column.empty')}
            </li>
          ) : null}
        </ul>
      </SortableContext>
      {folded ? (
        <Fold className="px-2" open={false} onToggle={() => setShowAll(true)}>
          {t('focus.shelf.showMore', { count: cardIds.length - keep })}
        </Fold>
      ) : null}
      {readOnly || (stacked && column.is_done_column) ? null : (
        <form onSubmit={(e) => void submit(e)} className="flex shrink-0 flex-wrap gap-2">
          <Plus
            aria-hidden="true"
            className="pointer-events-none -mr-9 ml-2.5 size-4 shrink-0 self-start text-muted-foreground mt-3.5"
            strokeWidth={1.75}
          />
          <input
            aria-label={t('focus.column.cardTitle', { column: column.title })}
            value={draft}
            maxLength={200}
            enterKeyHint="done"
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('focus.column.addCard')}
            className="h-11 min-w-0 flex-[1_1_8rem] rounded-md border border-transparent bg-transparent pr-3 pl-10 text-base transition-colors duration-150 outline-none placeholder:text-muted-foreground hover:bg-card focus-visible:border-ring focus-visible:bg-card focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
          />
          {draft.trim() === '' ? null : (
            <Button type="submit" className="px-4">
              {t('focus.quick.add')}
            </Button>
          )}
          {assignees && draft.trim() !== '' ? (
            <SelectField
              hideLabel
              className="w-full"
              label={t('spaces.assignee.label')}
              value={assignee}
              onChange={setPicked}
            >
              <option value="">{t('focus.who.free')}</option>
              {assignees.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name}
                </option>
              ))}
            </SelectField>
          ) : null}
        </form>
      )}
    </section>
  );
}

function SortableCard({
  card,
  now,
  options,
  disabled,
  spentSeconds,
  running,
  onOpen,
  onToggle,
  onStart,
}: {
  card: Card;
  now: Date;
  options: DayOptions;
  disabled: boolean;
  spentSeconds: number;
  running: boolean;
  onOpen: () => void;
  onToggle: (() => void) | undefined;
  onStart: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, data: { type: 'card' }, disabled });
  // Mouse/sentuh bisa menggeser dari seluruh kartu; keyboard hanya dari pegangan, supaya Enter
  // pada kartu tetap membuka detail.
  const handlers = (disabled ? {} : (listeners ?? {})) as Handlers;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'opacity-40')}
      onMouseDown={handlers.onMouseDown}
      onTouchStart={handlers.onTouchStart}
    >
      <CardTile
        card={card}
        now={now}
        options={options}
        spentSeconds={spentSeconds}
        running={running}
        onOpen={onOpen}
        onToggle={onToggle}
        onStart={onStart}
        handle={
          disabled ? null : (
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              onKeyDown={handlers.onKeyDown}
              aria-label={t('focus.dnd.handleCard', { title: card.title })}
              className={HANDLE_CLASS}
            >
              <GripVertical aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
          )
        }
      />
    </li>
  );
}
