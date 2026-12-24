import type { RowOf } from '@lazy-breaker/core';
import { Button, EmptyState, TextField } from '@lazy-breaker/ui';
import { ChevronRight, Kanban, Plus, SquareKanban } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { createBoard } from '../lib/board-actions';
import { useBoardRepos } from '../lib/hooks';
import { useNow } from '../lib/use-now';
import { formatSpent } from '../lib/spent';
import { useStringList } from '@/shared/use-string-list';

interface BoardStats {
  total: number;
  done: number;
  seconds: number;
  /** Tenggat terdekat di antara kartu yang belum selesai. */
  due: string | null;
}

/** Daftar papan tugas (tab "Tugas" di Produktif) + buat board baru. */
export function BoardList({
  boards,
  cards,
  cardSeconds,
  timeZone,
  spaceId,
  readOnly = false,
}: {
  boards: RowOf<'boards'>[];
  cards: RowOf<'cards'>[];
  cardSeconds: Map<string, number>;
  timeZone: string;
  /** Ruang aktif: board baru dibuat di sini. */
  spaceId: string | undefined;
  /** Pembaca di ruang tim: tidak bisa membuat board. */
  readOnly?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const emptyHighlights = useStringList('focus.emptyHighlights');
  const navigate = useNavigate();
  const repos = useBoardRepos();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const stats = useMemo(() => {
    const byBoard = new Map<string, BoardStats>();
    for (const card of cards) {
      const entry = byBoard.get(card.board_id) ?? { total: 0, done: 0, seconds: 0, due: null };
      entry.total += 1;
      if (card.completed_at !== null) entry.done += 1;
      else if (card.due_at && (!entry.due || Date.parse(card.due_at) < Date.parse(entry.due))) {
        entry.due = card.due_at;
      }
      entry.seconds += cardSeconds.get(card.id) ?? 0;
      byBoard.set(card.board_id, entry);
    }
    return byBoard;
  }, [cards, cardSeconds]);

  const dueText = (due: string | null) => {
    if (!due) return t('focus.boardRow.noDue');
    const date = new Intl.DateTimeFormat(i18n.language, {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(new Date(due));
    return t(Date.parse(due) < now.getTime() ? 'focus.boardRow.late' : 'focus.boardRow.due', {
      date,
    });
  };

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
  const empty = visible.length === 0 && !showArchived;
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

      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">
          {showArchived ? t('focus.archivedBoards') : t('focus.boards')}
        </h2>
        {/* Saat masih kosong, tombol buatnya ada di ajakan di bawah. */}
        {readOnly || empty ? null : (
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('focus.newBoard')}
          </Button>
        )}
      </div>
      {empty ? (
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
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {visible.map((board) => {
            const s = stats.get(board.id);
            const progress = s
              ? t('focus.boardRow.progress', { done: s.done, total: s.total })
              : t('focus.boardRow.noCards');
            return (
              <li key={board.id}>
                <Link
                  to={`/focus/boards/${board.id}`}
                  className="flex items-center gap-3.5 px-4 py-3.5 transition-colors duration-150 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-5"
                >
                  <SquareKanban aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{board.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {dueText(s?.due ?? null)}
                    </span>
                    {s && s.seconds >= 60 ? (
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {t('focus.log.boardTime', { time: formatSpent(s.seconds, t) })}
                      </span>
                    ) : null}
                    <span className="mt-1 block text-xs text-muted-foreground tabular-nums sm:hidden">
                      {progress}
                    </span>
                  </span>
                  <span className="hidden w-56 shrink-0 sm:block">
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {progress}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1.5 block h-1.5 overflow-hidden rounded-[2px] bg-secondary"
                    >
                      <span
                        className="block h-full bg-primary"
                        style={{ width: `${String(s ? (s.done / s.total) * 100 : 0)}%` }}
                      />
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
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
