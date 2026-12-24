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
import { Badge, Button, cn } from '@lazy-breaker/ui';
import { GripVertical, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { formatSpent } from '../lib/spent';
import { CardTile } from './CardTile';

type Card = RowOf<'cards'>;
type Column = RowOf<'board_columns'>;
type Containers = Record<string, string[]>;

export interface BoardViewProps {
  columns: Column[];
  /** Kartu yang ditampilkan (sudah difilter), urut posisi. */
  cards: Card[];
  /** Jumlah semua kartu per kolom (untuk WIP), tidak terpengaruh filter. */
  totals: Record<string, number>;
  now: Date;
  options: DayOptions;
  /** Filter aktif: geser kartu dimatikan agar indeks tidak salah hitung. */
  cardDragDisabled: boolean;
  onOpenCard: (card: Card) => void;
  onStartCard: (card: Card) => void;
  onOpenColumn: (column: Column) => void;
  onAddCard: (column: Column, title: string) => Promise<void>;
  onMoveCard: (card: Card, toColumn: Column, toIndex: number) => Promise<void>;
  onMoveColumn: (column: Column, toIndex: number) => Promise<void>;
  /** Total waktu kerja per kartu (catatan waktu). */
  cardSeconds: Map<string, number>;
  /** Kartu yang timernya sedang berjalan. */
  runningCardId: string | null;
  /** Pembaca di ruang tim: tanpa tambah kartu & pengaturan kolom. */
  readOnly?: boolean;
}

function groupCards(columns: Column[], cards: Card[]): Containers {
  const out: Containers = Object.fromEntries(columns.map((c) => [c.id, []]));
  for (const card of cards) out[card.column_id]?.push(card.id);
  return out;
}

/**
 * Board ala Trello dengan @dnd-kit: mouse (geser 5px), sentuh (tahan 250 ms supaya gulir tetap
 * jalan), dan keyboard (pegangan + panah). Selama kartu digeser, urutan disimpan di state lokal
 * (`dragItems`) dan baru ditulis ke database saat diletakkan.
 */
export function BoardView(props: BoardViewProps) {
  const { columns, cards, now, options } = props;
  const { t } = useTranslation();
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

  const activeCard = activeId !== null ? cardById.get(String(activeId)) : undefined;
  const activeColumn = activeId !== null ? columnById.get(String(activeId)) : undefined;

  return (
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
        <div className="relative flex snap-x snap-mandatory items-start gap-3 overflow-x-auto pb-4 sm:snap-none">
          {columns.map((column) => (
            <SortableColumn
              key={column.id}
              column={column}
              cardIds={items[column.id] ?? []}
              cardById={cardById}
              {...props}
            />
          ))}
        </div>
      </SortableContext>
      <DragOverlay>
        {activeCard ? (
          <CardTile card={activeCard} now={now} options={options} dragging />
        ) : activeColumn ? (
          <div className="w-72 rounded-xl border bg-secondary p-3 text-sm font-semibold shadow-lg">
            {activeColumn.title}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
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
  onStartCard,
  onOpenColumn,
  onAddCard,
  cardSeconds,
  runningCardId,
  readOnly = false,
}: BoardViewProps & { column: Column; cardIds: string[]; cardById: Map<string, Card> }) {
  const { t } = useTranslation();
  const columnSeconds = cardIds.reduce((sum, id) => sum + (cardSeconds.get(id) ?? 0), 0);
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id, data: { type: 'column' }, disabled: readOnly });
  const [draft, setDraft] = useState('');
  const count = totals[column.id] ?? 0;
  const overLimit = column.wip_limit !== null && count > column.wip_limit;

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const title = draft.trim().slice(0, 200);
    if (!title) return;
    await onAddCard(column, title);
    setDraft('');
  };

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={column.title}
      className={cn(
        'flex max-h-[calc(100dvh-14rem)] w-[85vw] max-w-80 shrink-0 snap-start flex-col rounded-xl border bg-secondary/60 sm:w-72',
        overLimit && 'border-destructive',
        isDragging && 'opacity-40',
      )}
    >
      <header className="flex items-center gap-1 px-2 pt-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('focus.dnd.handleColumn', { title: column.title })}
          className="flex size-9 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GripVertical aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{column.title}</h2>
        {column.is_done_column ? (
          <Badge variant="outline">{t('focus.column.doneBadge')}</Badge>
        ) : null}
        <span
          className={cn(
            'px-1 text-xs tabular-nums text-muted-foreground',
            overLimit && 'font-semibold text-destructive',
          )}
          title={
            overLimit
              ? t('focus.column.wipExceeded', { count, limit: column.wip_limit })
              : undefined
          }
        >
          {column.wip_limit !== null ? `${count}/${column.wip_limit}` : count}
          {overLimit ? (
            <span className="sr-only">
              {t('focus.column.wipExceeded', { count, limit: column.wip_limit })}
            </span>
          ) : null}
        </span>
        {readOnly ? null : (
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={t('focus.column.settings', { title: column.title })}
            onClick={() => onOpenColumn(column)}
          >
            <Settings2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Button>
        )}
      </header>
      {columnSeconds >= 60 ? (
        <p className="px-4 text-xs tabular-nums text-muted-foreground">
          {t('focus.log.columnTime', { time: formatSpent(columnSeconds, t) })}
        </p>
      ) : null}
      <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-12 flex-col gap-2 overflow-y-auto px-2 py-2">
          {cardIds.map((id) => {
            const card = cardById.get(id);
            return card ? (
              <SortableCard
                key={id}
                card={card}
                now={now}
                options={options}
                disabled={cardDragDisabled}
                spentSeconds={cardSeconds.get(card.id) ?? 0}
                running={runningCardId === card.id}
                onOpen={() => onOpenCard(card)}
                // Pembaca tidak memakai timer ruang (11 §3.1).
                onStart={readOnly ? undefined : () => onStartCard(card)}
              />
            ) : null;
          })}
          {cardIds.length === 0 ? (
            <li className="px-2 py-3 text-center text-xs text-muted-foreground">
              {t('focus.column.empty')}
            </li>
          ) : null}
        </ul>
      </SortableContext>
      {readOnly ? null : (
        <form onSubmit={(e) => void submit(e)} className="flex gap-1 border-t p-2">
          <label className="sr-only" htmlFor={`add-${column.id}`}>
            {t('focus.column.cardTitle')}
          </label>
          <input
            id={`add-${column.id}`}
            value={draft}
            maxLength={200}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('focus.column.addCard')}
            className="h-11 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
          />
          <Button
            type="submit"
            size="icon"
            variant="secondary"
            aria-label={t('focus.column.addCard')}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
          </Button>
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
  onStart,
}: {
  card: Card;
  now: Date;
  options: DayOptions;
  disabled: boolean;
  spentSeconds: number;
  running: boolean;
  onOpen: () => void;
  onStart?: () => void;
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
  // dnd-kit mengetik listener sebagai `Function`; bentuk aslinya handler event React biasa.
  const handlers = (disabled ? {} : (listeners ?? {})) as Partial<
    Record<'onMouseDown' | 'onTouchStart' | 'onKeyDown', (event: SyntheticEvent) => void>
  >;
  const pointer = { onMouseDown: handlers.onMouseDown, onTouchStart: handlers.onTouchStart };
  const keyboard = { onKeyDown: handlers.onKeyDown };
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'opacity-40')}
      {...pointer}
    >
      <CardTile
        card={card}
        now={now}
        options={options}
        spentSeconds={spentSeconds}
        running={running}
        onOpen={onOpen}
        onStart={onStart}
        handle={
          disabled ? null : (
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...keyboard}
              aria-label={t('focus.dnd.handleCard', { title: card.title })}
              className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground opacity-60 outline-none group-hover:opacity-100 hover:bg-secondary focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GripVertical aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
          )
        }
      />
    </li>
  );
}
