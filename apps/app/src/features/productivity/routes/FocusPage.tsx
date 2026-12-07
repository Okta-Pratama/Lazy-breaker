import { Button, EmptyState, Skeleton, TextField } from '@lazy-breaker/ui';
import { ChartColumn, ClipboardPen, Kanban, Play, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { ManualSheet, type ManualInput } from '../components/ManualSheet';
import { createBoard } from '../lib/board-actions';
import {
  useActivityTypes,
  useAllCards,
  useBoardRepos,
  useBoards,
  useDayOptions,
} from '../lib/hooks';
import { useManualCapMinutes } from '../lib/settings';
import { useTimerStore } from '../lib/timer-store';

export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { db, session } = useData();
  const boards = useBoards();
  const cards = useAllCards();
  const repos = useBoardRepos();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSaved, setManualSaved] = useState(false);
  const types = useActivityTypes();
  const options = useDayOptions();
  const capMinutes = useManualCapMinutes();
  const sessionsRepo = useRepository('activity_sessions');
  const requestStart = useTimerStore((s) => s.requestStart);

  const saveManual = async (input: ManualInput) => {
    if (!sessionsRepo || !session) return;
    const spaceId = await personalSpaceId(db, session.userId);
    if (!spaceId) return;
    const seconds = input.durationMinutes * 60;
    await sessionsRepo.create({
      space_id: spaceId,
      device_id: null,
      activity_type_id: input.activityTypeId,
      card_id: null,
      book_id: null,
      whiteboard_id: null,
      source: 'manual',
      started_at: input.startedAt.toISOString(),
      ended_at: new Date(input.startedAt.getTime() + seconds * 1000).toISOString(),
      paused_seconds: 0,
      active_seconds: seconds,
      note: input.note,
      focus_rating: null,
      idle_seconds: 0,
      idle_kept_seconds: 0,
    });
    setManualOpen(false);
    setManualSaved(true);
  };

  const openCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of cards ?? []) {
      if (card.completed_at === null)
        counts.set(card.board_id, (counts.get(card.board_id) ?? 0) + 1);
    }
    return counts;
  }, [cards]);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const title = name.trim().slice(0, 80);
    if (!title || !repos || !session || !boards) return;
    const spaceId = await personalSpaceId(db, session.userId);
    if (!spaceId) return;
    const board = await createBoard(repos, { title, spaceId, existing: boards }, [
      t('focus.defaultColumns.todo'),
      t('focus.defaultColumns.doing'),
      t('focus.defaultColumns.done'),
    ]);
    setName('');
    setCreating(false);
    void navigate(`/focus/boards/${board.id}`);
  };

  if (!boards) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-32 w-full" />
      </div>
    );
  }

  const visible = boards.filter((b) => b.is_archived === showArchived);
  const archivedCount = boards.filter((b) => b.is_archived).length;

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('focus.title')}
        description={t('focus.subtitle')}
        actions={
          <>
            <Button
              onClick={() =>
                requestStart({
                  cardId: null,
                  activityTypeId: null,
                  spaceId: null,
                  immediate: false,
                })
              }
            >
              <Play aria-hidden="true" strokeWidth={1.75} />
              {t('focus.timer.startFree')}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setManualSaved(false);
                setManualOpen(true);
              }}
            >
              <ClipboardPen aria-hidden="true" strokeWidth={1.75} />
              {t('focus.manual.title')}
            </Button>
            <Button asChild variant="outline">
              <Link to="/focus/stats">
                <ChartColumn aria-hidden="true" strokeWidth={1.75} />
                {t('focus.openStats')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/settings/productivity" aria-label={t('focus.settings.link')}>
                <Settings2 aria-hidden="true" strokeWidth={1.75} />
                {t('common.settings')}
              </Link>
            </Button>
          </>
        }
      />
      {manualSaved ? (
        <p role="status" className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('focus.manual.saved')}
        </p>
      ) : null}
      {options && types ? (
        <ManualSheet
          open={manualOpen}
          types={types}
          options={options}
          capMinutes={capMinutes}
          onClose={() => setManualOpen(false)}
          onSave={saveManual}
        />
      ) : null}

      {creating ? (
        <form
          onSubmit={(e) => void submit(e)}
          className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border p-4"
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

      <div className="mt-6 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground">
          {showArchived ? t('focus.archivedBoards') : t('focus.boards')}
        </h2>
        <Button variant="ghost" size="sm" onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('focus.newBoard')}
        </Button>
      </div>
      {visible.length === 0 && !showArchived ? (
        <EmptyState
          icon={Kanban}
          title={t('focus.emptyTitle')}
          description={t('focus.emptyDescription')}
          action={{ label: t('focus.action'), onClick: () => setCreating(true) }}
        />
      ) : (
        <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((board) => (
            <li key={board.id}>
              <Link
                to={`/focus/boards/${board.id}`}
                className="flex min-h-20 flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm transition-colors duration-150 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="font-semibold">{board.title}</span>
                <span className="text-xs text-muted-foreground">
                  {t('focus.openCount', { count: openCounts.get(board.id) ?? 0 })}
                </span>
              </Link>
            </li>
          ))}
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
    </div>
  );
}
