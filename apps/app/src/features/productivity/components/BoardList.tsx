import type { RowOf } from '@lazy-breaker/core';
import { Button, EmptyState, TextField } from '@lazy-breaker/ui';
import { Kanban, Plus } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { createBoard } from '../lib/board-actions';
import { useBoardRepos } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import { useStringList } from '@/shared/use-string-list';

/** Daftar board (tab "Papan" di Produktif) + buat board baru. */
export function BoardList({
  boards,
  cards,
  cardSeconds,
  spaceId,
  readOnly = false,
}: {
  boards: RowOf<'boards'>[];
  cards: RowOf<'cards'>[];
  cardSeconds: Map<string, number>;
  /** Ruang aktif: board baru dibuat di sini. */
  spaceId: string | undefined;
  /** Pembaca di ruang tim: tidak bisa membuat board. */
  readOnly?: boolean;
}) {
  const { t } = useTranslation();
  const emptyHighlights = useStringList('focus.emptyHighlights');
  const navigate = useNavigate();
  const repos = useBoardRepos();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const stats = useMemo(() => {
    const byBoard = new Map<string, { open: number; seconds: number }>();
    for (const card of cards) {
      const entry = byBoard.get(card.board_id) ?? { open: 0, seconds: 0 };
      if (card.completed_at === null) entry.open += 1;
      entry.seconds += cardSeconds.get(card.id) ?? 0;
      byBoard.set(card.board_id, entry);
    }
    return byBoard;
  }, [cards, cardSeconds]);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const title = name.trim().slice(0, 80);
    if (!title || !repos || !spaceId || readOnly) return;
    const board = await createBoard(repos, { title, spaceId, existing: boards }, [
      t('focus.defaultColumns.todo'),
      t('focus.defaultColumns.doing'),
      t('focus.defaultColumns.done'),
    ]);
    setName('');
    setCreating(false);
    void navigate(`/focus/boards/${board.id}`);
  };

  const visible = boards.filter((b) => b.is_archived === showArchived);
  const archivedCount = boards.filter((b) => b.is_archived).length;

  return (
    <>
      {readOnly ? (
        <p role="note" className="mb-4 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      {creating && !readOnly ? (
        <form
          onSubmit={(e) => void submit(e)}
          className="mb-4 flex flex-wrap items-end gap-2 rounded-lg border bg-card p-5"
        >
          <TextField
            className="min-w-56 flex-1"
            label={t('focus.boardName')}
            value={name}
            maxLength={80}
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" disabled={!name.trim()}>
            {t('focus.create')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
            {t('focus.cancel')}
          </Button>
        </form>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-muted-foreground">
          {showArchived ? t('focus.archivedBoards') : t('focus.boards')}
        </h2>
        {readOnly ? null : (
          <Button variant="ghost" size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('focus.newBoard')}
          </Button>
        )}
      </div>
      {visible.length === 0 && !showArchived ? (
        <EmptyState
          icon={Kanban}
          title={t('focus.emptyTitle')}
          description={t('focus.emptyDescription')}
          highlights={emptyHighlights}
          action={
            readOnly ? undefined : { label: t('focus.action'), onClick: () => setCreating(true) }
          }
        />
      ) : (
        <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((board) => {
            const s = stats.get(board.id);
            return (
              <li key={board.id}>
                <Link
                  to={`/focus/boards/${board.id}`}
                  className="flex min-h-20 flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm transition-colors duration-150 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-medium">{board.title}</span>
                  <span className="flex justify-between gap-2 text-xs text-muted-foreground">
                    <span>{t('focus.openCount', { count: s?.open ?? 0 })}</span>
                    {s && s.seconds >= 60 ? (
                      <span className="tabular-nums">
                        {t('focus.log.boardTime', { time: formatSpent(s.seconds, t) })}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {archivedCount > 0 ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-4"
          onClick={() => setShowArchived((v) => !v)}
        >
          {showArchived ? t('focus.boards') : `${t('focus.archivedBoards')} (${archivedCount})`}
        </Button>
      ) : null}
    </>
  );
}
