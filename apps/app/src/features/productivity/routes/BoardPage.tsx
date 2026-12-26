import { filterCards, type CardFilter, type RowOf } from '@lazy-breaker/core';
import { Button, cn, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { Kanban, Settings2, SlidersHorizontal } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTeamContext } from '@/features/spaces';
import { useRefreshFrames } from '@/features/workspace';
import { Page, PAGE_CLASS, PageHeader } from '@/shared/Page';
import { useBackState } from '@/shared/use-back-to';
import { useUndoable } from '@/shared/use-undoable';
import { BoardFilters } from '../components/BoardFilters';
import { BoardSettings } from '../components/BoardSettings';
import { BoardView } from '../components/BoardView';
import { CardHost } from '../components/CardHost';
import { ColumnSheet, type ColumnPatch } from '../components/ColumnSheet';
import {
  createCard,
  createColumn,
  deleteBoard,
  deleteColumn,
  moveCard,
  moveColumn,
  updateColumn,
} from '../lib/board-actions';
import { CardPeopleContext } from '../lib/card-people';
import { useBoardData, useBoardRepos, useDayOptions } from '../lib/hooks';
import { useTimerStore } from '../lib/timer-store';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useMoveTo } from '../lib/use-move-to';
import { useNow } from '../lib/use-now';
import { useRunningSession } from '../lib/use-timer';

type Column = RowOf<'board_columns'>;

/** Kembali ke tab "Tugas" di layar Produktif, bukan ke jadwal. */
const BOARDS_PATH = '/focus?view=boards';

/** Berapa pilihan yang sedang dipakai menyaring. */
function filterCount(filter: CardFilter): number {
  return (
    (filter.labels?.length ?? 0) +
    (filter.priorities?.length ?? 0) +
    (filter.due === undefined ? 0 : 1)
  );
}

export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const filterId = useId();
  const [params, setParams] = useSearchParams();
  const data = useBoardData(id);
  const repos = useBoardRepos();
  const options = useDayOptions();
  const team = useTeamContext(data?.board.space_id);
  useRefreshFrames(data?.board.space_id, !team?.readOnly);
  const now = useNow();
  const [filtering, setFiltering] = useState(false);
  const [filter, setFilter] = useState<CardFilter>({});
  const [columnId, setColumnId] = useState<string | null>(null);
  const [boardSheet, setBoardSheet] = useState(false);
  const undoable = useUndoable();
  const moveTo = useMoveTo();
  const requestStart = useTimerStore((s) => s.requestStart);
  const cardSeconds = useCardSeconds();
  const running = useRunningSession();
  const origin = useBackState();

  const setOpenCard = (cardId: string) => {
    const next = new URLSearchParams(params);
    next.set('card', cardId);
    setParams(next, { replace: true, preventScrollReset: true, state: origin });
  };

  const filtered = useMemo(
    () => (data && options ? filterCards(data.cards, filter, now, options) : []),
    [data, options, filter, now],
  );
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

  if (data === undefined || !options) {
    return (
      <div className={cn(PAGE_CLASS, 'max-w-none')} aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 flex gap-4 overflow-hidden">
          <Skeleton className="h-64 w-72 shrink-0" />
          <Skeleton className="h-64 w-72 shrink-0" />
        </div>
      </div>
    );
  }

  if (data === null) {
    return (
      <Page title={t('focus.boardTitle')} backTo={BOARDS_PATH}>
        <EmptyState
          icon={Kanban}
          title={t('focus.board.notFoundTitle')}
          description={t('focus.board.notFoundDescription')}
          action={{ label: t('focus.board.back'), onClick: () => void navigate(BOARDS_PATH) }}
        />
      </Page>
    );
  }

  const { board, columns, cards } = data;
  const readOnly = Boolean(team?.readOnly);
  const openColumn = columns.find((c) => c.id === columnId) ?? null;
  const active = filterCount(filter);
  const doneColumn = columns.find((c) => c.is_done_column);
  const firstColumn = columns.find((c) => !c.is_done_column);

  const run = (work: Promise<unknown>) => {
    work.catch((error: unknown) => console.error('Perubahan papan gagal disimpan', error));
  };
  const setArchived = (is_archived: boolean) => {
    if (repos) run(repos.boards.update(board.id, { is_archived }));
  };

  const onMoveColumn = async (column: Column, toIndex: number) => {
    if (repos) await moveColumn(repos, columns, column.id, toIndex);
  };

  return (
    <div className={cn(PAGE_CLASS, 'max-w-none')}>
      <PageHeader
        title={board.title}
        backTo={origin?.back ?? BOARDS_PATH}
        backState={origin?.origin}
        actions={
          <>
            <Button
              variant="outline"
              aria-expanded={filtering}
              aria-controls={filterId}
              onClick={() => setFiltering((open) => !open)}
            >
              <SlidersHorizontal aria-hidden="true" strokeWidth={1.75} />
              {t('focus.filter.title')}
              {active > 0 ? ` (${String(active)})` : null}
            </Button>
            {readOnly ? null : (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('focus.board.settings')}
                onClick={() => setBoardSheet(true)}
              >
                <Settings2 aria-hidden="true" strokeWidth={1.75} />
              </Button>
            )}
          </>
        }
      />
      <div className="mt-4 flex flex-col gap-4 empty:hidden">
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
        {readOnly ? (
          <p role="note" className="rounded-md bg-secondary px-3.5 py-2.5 text-sm">
            {t('spaces.readOnly')}
          </p>
        ) : null}
        {filtering ? (
          <BoardFilters id={filterId} labels={labels} filter={filter} onChange={setFilter} />
        ) : null}
        {active > 0 ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <p role="status">
              {filtered.length === 0
                ? t('focus.filter.noMatch')
                : t('focus.filter.match', { shown: filtered.length, total: cards.length })}
              {readOnly ? null : ` ${t('focus.filter.dragDisabled')}`}
            </p>
            <Button variant="link" size="link" onClick={() => setFilter({})}>
              {t('focus.filter.clear')}
            </Button>
          </div>
        ) : null}
        {columns.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('focus.board.noColumns')}</p>
        ) : null}
      </div>

      <div className="mt-6 min-w-0">
        <CardPeopleContext.Provider value={team?.nameOf ?? null}>
          <BoardView
            columns={columns}
            cards={filtered}
            totals={totals}
            now={now}
            options={options}
            cardDragDisabled={active > 0 || readOnly}
            onOpenCard={(card) => setOpenCard(card.id)}
            toggleTarget={(card) =>
              readOnly ? undefined : card.completed_at ? doneColumn && firstColumn : doneColumn
            }
            onToggleCard={(card, target) => run(moveTo(card, target))}
            onStartCard={(card) =>
              requestStart({
                cardId: card.id,
                activityTypeId: card.activity_type_id,
                spaceId: card.space_id,
                immediate: card.activity_type_id !== null,
              })
            }
            onOpenColumn={(column) => setColumnId(column.id)}
            onAddColumn={async (title) => {
              if (repos) await createColumn(repos, board, title, columns);
            }}
            onAddCard={async (column, title) => {
              if (repos) await createCard(repos, column, title, cards, new Date());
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
          run(
            undoable(board.title, ['boards', 'board_columns', 'cards'], () =>
              deleteBoard(repos, board, columns, cards),
            ).then(() => navigate(BOARDS_PATH)),
          );
        }}
      />
    </div>
  );
}
