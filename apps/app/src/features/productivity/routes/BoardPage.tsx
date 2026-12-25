import { useUndoable } from '@/shared/use-undoable';
import { filterCards, type CardFilter, type RowOf } from '@lazy-breaker/core';
import type { UpdatePatch } from '@lazy-breaker/db';
import { Button, EmptyState, Skeleton, TextField } from '@lazy-breaker/ui';
import { ArrowLeft, Kanban, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTeamContext } from '@/features/spaces';
import { useRefreshFrames } from '@/features/workspace';
import { Page } from '@/shared/Page';
import { useBackState } from '@/shared/use-back-to';
import { useDocumentTitle } from '@/shared/use-document-title';
import { CardPeopleContext } from '../lib/card-people';
import { useTimerStore } from '../lib/timer-store';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';
import { useRunningSession } from '../lib/use-timer';
import { BoardFilters } from '../components/BoardFilters';
import { BoardView } from '../components/BoardView';
import { CardSheet } from '../components/CardSheet';
import { BoardSettings } from '../components/BoardSettings';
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
import {
  useActivityTypes,
  useBoardData,
  useBoardRepos,
  useBooks,
  useSpaceWhiteboards,
  useDayOptions,
} from '../lib/hooks';

type Card = RowOf<'cards'>;
type Column = RowOf<'board_columns'>;

/** Kembali ke tab "Papan" di layar Produktif, bukan ke catatan waktu. */
const BOARDS_PATH = '/focus?view=boards';

export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const data = useBoardData(id);
  const repos = useBoardRepos();
  const options = useDayOptions();
  const activityTypes = useActivityTypes();
  const books = useBooks();
  const whiteboards = useSpaceWhiteboards(data?.board.space_id);
  const team = useTeamContext(data?.board.space_id);
  useRefreshFrames(data?.board.space_id, !team?.readOnly);
  const now = useNow();
  const [filter, setFilter] = useState<CardFilter>({});
  const [columnId, setColumnId] = useState<string | null>(null);
  const [boardSheet, setBoardSheet] = useState(false);
  const [newColumn, setNewColumn] = useState('');
  const undoable = useUndoable();
  const requestStart = useTimerStore((s) => s.requestStart);
  const cardSeconds = useCardSeconds();
  const sessions = useMySessions();
  const running = useRunningSession();

  const origin = useBackState();
  const backTo = origin?.back ?? BOARDS_PATH;
  useDocumentTitle(data?.board.title);

  const openCardId = params.get('card');
  const setOpenCard = (cardId: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (cardId) next.set('card', cardId);
        else next.delete('card');
        return next;
      },
      { replace: true, state: origin },
    );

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
      <div className="px-4 py-6" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <div className="mt-4 flex gap-3">
          <Skeleton className="h-64 w-72" />
          <Skeleton className="h-64 w-72" />
        </div>
      </div>
    );
  }

  if (data === null) {
    return (
      <Page title={t('focus.boardTitle')}>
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
  const openCard = cards.find((c) => c.id === openCardId) ?? null;
  const openColumn = columns.find((c) => c.id === columnId) ?? null;
  const filterActive = Boolean(filter.labels?.length || filter.priorities?.length || filter.due);

  const run = (work: Promise<unknown>) => {
    work.catch((error: unknown) => console.error('Perubahan board gagal disimpan', error));
  };

  const onAddCard = async (column: Column, title: string) => {
    if (repos) await createCard(repos, column, title, cards, new Date());
  };
  const onMoveCard = async (card: Card, toColumn: Column, toIndex: number) => {
    if (repos) await moveCard(repos, card, toColumn, toIndex, cards, new Date());
  };
  const onMoveColumn = async (column: Column, toIndex: number) => {
    if (repos) await moveColumn(repos, columns, column.id, toIndex);
  };
  const onSaveCard = async (card: Card, patch: UpdatePatch<'cards'>, toColumnId: string) => {
    if (!repos) return;
    await repos.cards.update(card.id, patch);
    const target = columns.find((c) => c.id === toColumnId);
    if (target && target.id !== card.column_id) {
      const count = cards.filter((c) => c.column_id === target.id).length;
      await moveCard(repos, { ...card, ...patch }, target, count, cards, new Date());
    }
  };
  const onSaveColumn = async (column: Column, patch: ColumnPatch) => {
    if (repos) await updateColumn(repos, column, patch, columns, cards, new Date());
  };
  const onAddColumn = (e: SyntheticEvent) => {
    e.preventDefault();
    const title = newColumn.trim().slice(0, 60);
    if (!title || !repos) return;
    run(createColumn(repos, board, title, columns).then(() => setNewColumn('')));
  };

  return (
    <div className="flex w-full flex-col px-5 py-6 sm:px-10 sm:py-10 lg:px-14">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="-ml-3 lg:-ml-12">
          <Link to={backTo} aria-label={t(origin ? 'common.back' : 'focus.board.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-2xl font-semibold tracking-tight">
          {board.title}
        </h1>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('focus.board.settings')}
          onClick={() => setBoardSheet(true)}
        >
          <Settings2 aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      {board.is_archived ? (
        <p className="mt-2 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('focus.board.archived')}
        </p>
      ) : null}

      <div className="mt-3">
        <BoardFilters labels={labels} filter={filter} onChange={setFilter} />
        {filterActive ? (
          <p className="mt-2 text-xs text-muted-foreground">{t('focus.filter.dragDisabled')}</p>
        ) : null}
        {filterActive && filtered.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground" role="status">
            {t('focus.filter.noMatch')}
          </p>
        ) : null}
      </div>

      {columns.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{t('focus.board.noColumns')}</p>
      ) : null}
      {team?.readOnly ? (
        <p role="note" className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      <div className="mt-4 min-w-0">
        <CardPeopleContext.Provider value={team?.nameOf ?? null}>
          <BoardView
            columns={columns}
            cards={filtered}
            totals={totals}
            now={now}
            options={options}
            cardDragDisabled={filterActive || Boolean(team?.readOnly)}
            onOpenCard={(card) => setOpenCard(card.id)}
            onStartCard={(card) =>
              requestStart({
                cardId: card.id,
                activityTypeId: card.activity_type_id,
                spaceId: card.space_id,
                immediate: card.activity_type_id !== null,
              })
            }
            onOpenColumn={(column) => setColumnId(column.id)}
            onAddCard={onAddCard}
            onMoveCard={onMoveCard}
            onMoveColumn={onMoveColumn}
            cardSeconds={cardSeconds}
            runningCardId={running?.card_id ?? null}
            readOnly={Boolean(team?.readOnly)}
          />
        </CardPeopleContext.Provider>
      </div>
      {team?.readOnly ? null : (
        <form onSubmit={onAddColumn} className="flex max-w-sm items-end gap-2">
          <TextField
            className="flex-1"
            label={t('focus.board.columnName')}
            value={newColumn}
            maxLength={60}
            onChange={(e) => setNewColumn(e.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={!newColumn.trim()}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('focus.board.addColumn')}
          </Button>
        </form>
      )}

      <CardSheet
        card={openCard}
        columns={columns}
        activityTypes={activityTypes ?? []}
        books={books ?? []}
        whiteboards={whiteboards ?? []}
        options={options}
        sessions={openCard ? (sessions ?? []).filter((s) => s.card_id === openCard.id) : []}
        onClose={() => setOpenCard(null)}
        onSave={onSaveCard}
        onDelete={async (card) => {
          if (repos) await undoable(card.title, ['cards'], () => repos.cards.softDelete(card.id));
        }}
        team={team ?? undefined}
      />
      <ColumnSheet
        column={openColumn}
        cardCount={openColumn ? (totals[openColumn.id] ?? 0) : 0}
        onClose={() => setColumnId(null)}
        onSave={onSaveColumn}
        onDelete={async (column) => {
          if (repos)
            await undoable(column.title, ['board_columns', 'cards'], () =>
              deleteColumn(repos, column, cards),
            );
        }}
      />
      <BoardSettings
        key={`${board.id}-${String(boardSheet)}`}
        open={boardSheet}
        board={board}
        onClose={() => setBoardSheet(false)}
        onRename={(title) => run(repos?.boards.update(board.id, { title }) ?? Promise.resolve())}
        onArchive={() =>
          run(
            repos?.boards.update(board.id, { is_archived: !board.is_archived }) ??
              Promise.resolve(),
          )
        }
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
