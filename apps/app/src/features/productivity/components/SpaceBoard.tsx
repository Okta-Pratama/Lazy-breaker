import { can, filterCards, type CardFilter, type RowOf } from '@lazy-breaker/core';
import {
  Button,
  EmptyState,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Skeleton,
} from '@lazy-breaker/ui';
import { ChevronDown, Ellipsis, Kanban, Plus, Settings2, SlidersHorizontal } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useTeamContext, type MySpace } from '@/features/spaces';
import { useRefreshFrames } from '@/features/workspace';
import { useUndoable } from '@/shared/use-undoable';
import {
  createBoard,
  createCard,
  createColumn,
  deleteBoard,
  deleteColumn,
  moveCard,
  moveColumn,
  updateColumn,
} from '../lib/board-actions';
import { addQuickTask, defaultColumns, type NewTask } from '../lib/add-quick-task';
import { CardPeopleContext } from '../lib/card-people';
import { useBoardData, useBoardRepos, useBoards, useDayOptions } from '../lib/hooks';
import { useTaskViewStore } from '../lib/task-view-store';
import { useTimerStore } from '../lib/timer-store';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useMoveTo } from '../lib/use-move-to';
import { useNow } from '../lib/use-now';
import { useTaskList } from '../lib/use-task-list';
import { useRunningSession } from '../lib/use-timer';
import { BoardCreateSheet } from './BoardCreateSheet';
import { BoardFilters } from './BoardFilters';
import { BoardSettings } from './BoardSettings';
import { BoardView } from './BoardView';
import { CardHost } from './CardHost';
import { ColumnSheet, type ColumnPatch } from './ColumnSheet';
import { QuickTask } from './QuickTask';
import { TeamTasksColumn } from './TeamTasksColumn';

type Column = RowOf<'board_columns'>;

/**
 * Baris tulis cepat: satu garis di bawahnya, tanpa kotak (About #273). Di HP tombol lain menyingkir
 * selama menulis, supaya tulisannya punya tempat.
 */
const BAR_CLASS =
  'flex items-center gap-1 border-b border-input transition-colors focus-within:border-ring sm:gap-2 max-sm:[&:has(input:not(:placeholder-shown))>button]:hidden';

/** Berapa pilihan yang sedang dipakai menyaring. */
function filterCount(filter: CardFilter): number {
  return (
    (filter.labels?.length ?? 0) +
    (filter.priorities?.length ?? 0) +
    (filter.assignees?.length ?? 0) +
    (filter.due === undefined ? 0 : 1)
  );
}

/**
 * Papan tugas satu ruang, langsung terbuka. Papan pribadi bisa beberapa dan dipilih di satu tombol;
 * tim hanya punya satu, jadi tombolnya hanya ada bila tim lama terlanjur punya lebih (About #246).
 * Papan pribadi juga punya baris tulis cepat dan kolom tugas dari tim (About #257).
 */
export function SpaceBoard({
  mine,
  actions,
}: {
  mine: MySpace;
  /** Di halaman tim tombol Saring duduk di kepala halaman. */
  actions?: HTMLElement | null;
}) {
  const { t } = useTranslation();
  const filterId = useId();
  const spaceId = mine.space.id;
  const me = useData().session?.userId ?? '';
  const [params, setParams] = useSearchParams();
  // Hasil kueri ruang sebelumnya masih terpakai sesaat setelah pindah ruang: saring lagi.
  const boards = useBoards(spaceId)?.filter((b) => b.space_id === spaceId);
  const chosenId = useTaskViewStore((s) => s.boards[spaceId]);
  const setBoard = useTaskViewStore((s) => s.setBoard);
  const open = boards?.filter((b) => !b.is_archived) ?? [];
  const archived = boards?.filter((b) => b.is_archived) ?? [];
  const isTeam = mine.kind === 'team';
  const board =
    boards?.find((b) => b.id === chosenId) ?? open[0] ?? (isTeam ? archived[0] : undefined);
  const loaded = useBoardData(board?.id);
  const data = loaded && loaded.board.id === board?.id ? loaded : undefined;
  const repos = useBoardRepos();
  const options = useDayOptions();
  const team = useTeamContext(spaceId);
  const readOnly = !can(mine.role, 'edit_content', mine.kind);
  useRefreshFrames(spaceId, !readOnly);
  const now = useNow();
  const [filtering, setFiltering] = useState(false);
  const [filter, setFilter] = useState<CardFilter>({});
  const [columnId, setColumnId] = useState<string | null>(null);
  const [boardSheet, setBoardSheet] = useState(false);
  const [creating, setCreating] = useState(false);
  const undoable = useUndoable();
  const moveTo = useMoveTo();
  const requestStart = useTimerStore((s) => s.requestStart);
  const cardSeconds = useCardSeconds();
  const running = useRunningSession();
  const { tasks: myTasks, complete, failed } = useTaskList({ pick: 'open' });

  const filtered = useMemo(
    () => (data && options ? filterCards(data.cards, filter, now, options) : []),
    [data, options, filter, now],
  );
  const teamTasks = useMemo(
    () => (isTeam ? [] : (myTasks ?? []).filter((task) => task.team !== null)),
    [isTeam, myTasks],
  );
  const shownTeamTasks = useMemo(() => {
    if (!options) return [];
    const cards = teamTasks.map((task) => task.card);
    const kept = new Set(filterCards(cards, filter, now, options).map((c) => c.id));
    return teamTasks.filter((task) => kept.has(task.card.id));
  }, [teamTasks, filter, now, options]);
  const totals = useMemo(() => {
    const out: Record<string, number> = {};
    for (const card of data?.cards ?? []) out[card.column_id] = (out[card.column_id] ?? 0) + 1;
    return out;
  }, [data]);
  const labels = useMemo(
    () =>
      [...new Set((data?.cards ?? []).flatMap((c) => c.labels))].sort((a, b) => a.localeCompare(b)),
    [data],
  );
  const people = useMemo(
    () => (team ? { me, nameOf: team.nameOf, faceOf: team.faceOf } : null),
    [team, me],
  );

  if (!boards || !options) return <Skeleton className="h-64 w-full" aria-busy="true" />;

  const run = (work: Promise<unknown>) => {
    work.catch((error: unknown) => console.error('Perubahan papan gagal disimpan', error));
  };
  const show = (boardId: string) => {
    setBoard(spaceId, boardId);
    setFilter({});
  };
  const create = async (title: string) => {
    if (!repos) return;
    const created = await createBoard(
      repos,
      { title, spaceId, existing: boards },
      defaultColumns(t),
    );
    setCreating(false);
    show(created.id);
  };
  const addQuick = async (task: NewTask) => {
    if (!repos) return;
    await addQuickTask(repos, task, { board, spaceId, existing: boards }, t);
    setFilter({});
  };
  const openCard = (card: RowOf<'cards'>) => {
    const next = new URLSearchParams(params);
    next.set('card', card.id);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const startCard = (card: RowOf<'cards'>) =>
    requestStart({
      cardId: card.id,
      activityTypeId: card.activity_type_id,
      spaceId: card.space_id,
      immediate: card.activity_type_id !== null,
    });
  const teamColumn =
    shownTeamTasks.length > 0 ? (
      <TeamTasksColumn
        tasks={shownTeamTasks}
        now={now}
        options={options}
        cardSeconds={cardSeconds}
        runningCardId={running?.card_id ?? null}
        failed={failed}
        onOpen={openCard}
        onStart={startCard}
        onComplete={complete}
      />
    ) : null;
  const createSheet = (
    <BoardCreateSheet open={creating} onClose={() => setCreating(false)} onCreate={create} />
  );
  const reader = readOnly ? (
    <p role="note" className="rounded-md bg-secondary px-3.5 py-2.5 text-sm">
      {t('spaces.readOnly')}
    </p>
  ) : null;

  if (!board && isTeam) {
    return (
      <div className="flex flex-col gap-4">
        {reader}
        <EmptyState
          icon={Kanban}
          title={t('focus.board.teamWaitTitle')}
          description={t(
            mine.role === 'owner' ? 'focus.board.teamWaitOwner' : 'focus.board.teamWaitMember',
          )}
        />
        <CardHost />
      </div>
    );
  }
  if (!board) {
    // Susunan luarnya sengaja sama dengan yang di bawah: begitu tugas pertama membuat papannya,
    // baris tulisnya tidak dipasang ulang dan kursornya tetap di sana.
    return (
      <>
        {null}
        <div className="mb-4 flex flex-col gap-4">
          <div className={BAR_CLASS}>
            <QuickTask options={options} onAdd={addQuick} />
          </div>
          <p className="text-sm text-muted-foreground">{t('focus.tasks.empty')}</p>
        </div>
        <div className="min-w-0">{teamColumn}</div>
        <CardHost onBoard />
      </>
    );
  }

  const columns = data?.columns ?? [];
  const cards = data?.cards ?? [];
  const openColumn = columns.find((c) => c.id === columnId) ?? null;
  const active = filterCount(filter);
  const narrowed = active > 0;
  const matching = filtered.length + shownTeamTasks.length;
  // Tugas yang ditambah selagi menyaring satu orang jadi miliknya; kalau tidak, ia langsung hilang.
  const onlyAssignee = filter.assignees?.length === 1 ? (filter.assignees[0] ?? null) : null;
  const doneColumn = columns.find((c) => c.is_done_column);
  const firstColumn = columns.find((c) => !c.is_done_column);
  const setArchived = (is_archived: boolean) => {
    if (repos) run(repos.boards.update(board.id, { is_archived }));
  };
  const onMoveColumn = async (column: Column, toIndex: number) => {
    if (repos) await moveColumn(repos, columns, column.id, toIndex);
  };
  const choices = (rows: RowOf<'boards'>[]) =>
    rows.map((b) => (
      <MenuRadioItem key={b.id} value={b.id}>
        <span className="min-w-0 wrap-break-word">{b.title}</span>
      </MenuRadioItem>
    ));

  const filterButton = (
    <Button
      variant={actions === undefined ? 'ghost' : 'outline'}
      className={
        actions === undefined
          ? 'shrink-0 px-2 font-normal text-muted-foreground max-sm:min-w-11 max-[359px]:min-w-9 max-[359px]:px-1'
          : 'max-sm:px-3.5'
      }
      aria-label={`${t('focus.filter.title')}${active > 0 ? ` (${String(active)})` : ''}`}
      aria-expanded={filtering}
      aria-controls={filterId}
      onClick={() => setFiltering((on) => !on)}
    >
      <SlidersHorizontal aria-hidden="true" strokeWidth={1.75} />
      <span className="max-sm:hidden">{t('focus.filter.title')}</span>
      {active > 0 ? <span>({active})</span> : null}
    </Button>
  );

  return (
    <>
      {actions ? createPortal(filterButton, actions) : null}
      {/* Di tim barisnya bisa kosong sama sekali: papannya langsung mulai di bawah kepala halaman. */}
      <div className="mb-4 flex flex-col gap-4 has-[>:only-child:empty]:hidden">
        <div
          className={
            isTeam || board.is_archived ? 'flex items-center gap-2 empty:hidden' : BAR_CLASS
          }
        >
          {isTeam || board.is_archived ? null : <QuickTask options={options} onAdd={addQuick} />}
          {isTeam && boards.length < 2 ? null : (
            <Menu>
              <MenuTrigger asChild>
                {boards.length < 2 ? (
                  // Papannya hanya satu: namanya tidak memilih apa pun, yang tinggal pengaturannya.
                  <Button
                    variant="ghost"
                    size="icon"
                    className="order-last -mr-3 shrink-0 text-muted-foreground"
                    aria-label={t('focus.board.choose', { title: board.title })}
                  >
                    <Ellipsis aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    className="max-w-40 min-w-0 px-2 font-normal max-sm:max-w-24"
                    aria-label={t('focus.board.choose', { title: board.title })}
                  >
                    <span className="min-w-0 truncate">{board.title}</span>
                    <ChevronDown aria-hidden="true" className="opacity-60" strokeWidth={1.75} />
                  </Button>
                )}
              </MenuTrigger>
              <MenuContent align="start">
                <MenuRadioGroup value={board.id} onValueChange={show}>
                  {choices(open)}
                  {archived.length > 0 ? (
                    <MenuLabel>{t('focus.archivedBoards', { count: archived.length })}</MenuLabel>
                  ) : null}
                  {choices(archived)}
                </MenuRadioGroup>
                {readOnly ? null : (
                  <>
                    <MenuSeparator />
                    <MenuItem onSelect={() => setBoardSheet(true)}>
                      <Settings2 aria-hidden="true" strokeWidth={1.75} />
                      {t('focus.board.settings')}
                    </MenuItem>
                    {isTeam ? null : (
                      <MenuItem onSelect={() => setCreating(true)}>
                        <Plus aria-hidden="true" strokeWidth={1.75} />
                        {t('focus.newBoard')}
                      </MenuItem>
                    )}
                  </>
                )}
              </MenuContent>
            </Menu>
          )}
          {actions === undefined ? filterButton : null}
        </div>
        {board.is_archived ? (
          <div
            role="note"
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-secondary px-3.5 py-2.5 text-sm"
          >
            {t('focus.board.archived')}
            {readOnly ? null : (
              <Button variant="link" size="link" onClick={() => setArchived(false)}>
                {t('focus.board.unarchive')}
              </Button>
            )}
          </div>
        ) : null}
        {reader}
        {filtering ? (
          <BoardFilters
            id={filterId}
            labels={labels}
            team={team}
            filter={filter}
            onChange={setFilter}
          />
        ) : null}
        {narrowed && data ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <p role="status">
              {matching === 0
                ? t('focus.filter.noMatch')
                : t('focus.filter.match', {
                    shown: matching,
                    total: cards.length + teamTasks.length,
                  })}
              {readOnly ? null : ` ${t('focus.filter.dragDisabled')}`}
            </p>
            <Button variant="link" size="link" onClick={() => setFilter({})}>
              {t('focus.filter.clear')}
            </Button>
          </div>
        ) : null}
        {data && columns.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('focus.board.noColumns')}</p>
        ) : null}
      </div>

      <div className="min-w-0">
        {data ? (
          <CardPeopleContext.Provider value={people}>
            <BoardView
              key={board.id}
              columns={columns}
              cards={filtered}
              totals={totals}
              now={now}
              options={options}
              cardDragDisabled={narrowed || readOnly}
              assignees={team?.members ?? null}
              newAssignee={onlyAssignee}
              extra={teamColumn}
              onOpenCard={openCard}
              toggleTarget={(card) =>
                readOnly ? undefined : card.completed_at ? doneColumn && firstColumn : doneColumn
              }
              onToggleCard={(card, target) => run(moveTo(card, target))}
              onStartCard={startCard}
              onOpenColumn={(column) => setColumnId(column.id)}
              onAddColumn={async (title) => {
                if (repos) await createColumn(repos, board, title, columns);
              }}
              onAddCard={async (column, title, assigneeId) => {
                if (!repos) return;
                await createCard(repos, column, title, cards, new Date(), {
                  assignee_id: assigneeId,
                });
              }}
              onMoveCard={async (card, toColumn, toIndex) => {
                if (repos) await moveCard(repos, card, toColumn, toIndex, cards, new Date());
              }}
              onMoveColumn={onMoveColumn}
              cardSeconds={cardSeconds}
              runningCardId={running?.card_id ?? null}
              readOnly={readOnly}
            />
          </CardPeopleContext.Provider>
        ) : (
          <Skeleton className="h-64 w-full" aria-busy="true" />
        )}
      </div>

      <CardHost onBoard />
      <ColumnSheet
        column={openColumn}
        cardCount={openColumn ? (totals[openColumn.id] ?? 0) : 0}
        index={openColumn ? columns.indexOf(openColumn) : 0}
        columnCount={columns.length}
        onClose={() => setColumnId(null)}
        onSave={async (column: Column, patch: ColumnPatch) => {
          if (repos) await updateColumn(repos, column, patch, columns, cards, new Date());
        }}
        onMove={onMoveColumn}
        onDelete={async (column) => {
          if (!repos) return;
          await undoable(column.title, ['board_columns', 'cards'], () =>
            deleteColumn(repos, column, cards),
          );
        }}
      />
      <BoardSettings
        open={boardSheet}
        board={board}
        onClose={() => setBoardSheet(false)}
        onRename={(title) => {
          if (repos) run(repos.boards.update(board.id, { title }));
        }}
        onArchive={() => setArchived(!board.is_archived)}
        onDelete={() => {
          if (!repos) return;
          setBoardSheet(false);
          run(
            undoable(board.title, ['boards', 'board_columns', 'cards'], () =>
              deleteBoard(repos, board, columns, cards),
            ),
          );
        }}
      />
      {createSheet}
    </>
  );
}
