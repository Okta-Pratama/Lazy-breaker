import { can, type RowOf } from '@lazy-breaker/core';
import { Section, Skeleton } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import type { ActiveSpace } from '@/features/spaces';
import { useMediaQuery } from '@/shared/use-media-query';
import { createBoard, createCard, createColumn } from '../lib/board-actions';
import { useAllCards, useBoardRepos, useBoards, useDayOptions } from '../lib/hooks';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useTaskList } from '../lib/use-task-list';
import { BoardCreateSheet } from './BoardCreateSheet';
import { BoardList } from './BoardList';
import { CardHost } from './CardHost';
import { QuickTask, type NewTask } from './QuickTask';
import { TaskList } from './TaskList';

const newest = (a: RowOf<'cards'>, b: RowOf<'cards'>) => (a.created_at > b.created_at ? a : b);

/**
 * Tab "Tugas": tugasku dengan isian tambah di atasnya, dan papan ruang aktif di sampingnya (di HP di
 * bawahnya). Di Ruang Pribadi tugasku dari semua tim ikut tampil, sama seperti di Hari Ini.
 */
export function TasksPanel({ active }: { active: ActiveSpace }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { db, session } = useData();
  const spaceId = active.space.id;
  const team = active.kind === 'team';
  // Hasil kueri ruang sebelumnya masih terpakai sesaat setelah berganti ruang; saring lagi supaya
  // papan ruang lain tidak sempat tampil.
  const boards = useBoards(spaceId)?.filter((b) => b.space_id === spaceId);
  const cards = useAllCards();
  const cardSeconds = useCardSeconds();
  const options = useDayOptions();
  const repos = useBoardRepos();
  const { tasks, complete, failed } = useTaskList({
    pick: 'open',
    spaceId: team ? spaceId : undefined,
  });
  const wide = useMediaQuery('(min-width: 1024px)');
  const [fresh, setFresh] = useState<readonly string[]>([]);
  const [creating, setCreating] = useState(false);

  if (!boards || !cards || !tasks || !options || !session) {
    return <Skeleton className="h-32 w-full" aria-busy="true" />;
  }

  const me = session.userId;
  const readOnly = !can(active.role, 'edit_content', active.kind);
  const open = boards.filter((b) => !b.is_archived);
  const columnTitles = [
    t('focus.defaultColumns.todo'),
    t('focus.defaultColumns.doing'),
    t('focus.defaultColumns.done'),
  ] as const;

  const create = async (title: string) => {
    if (!repos) return;
    const board = await createBoard(repos, { title, spaceId, existing: boards }, columnTitles);
    setCreating(false);
    void navigate(`/focus/boards/${board.id}`);
  };

  const add = async ({ title, dueAt, boardId }: NewTask) => {
    if (!repos) return;
    const board =
      open.find((b) => b.id === boardId) ??
      (await createBoard(
        repos,
        { title: t('focus.defaultBoard'), spaceId, existing: boards },
        columnTitles,
      ));
    const columns = (await db.rows('board_columns').where('space_id').equals(spaceId).toArray())
      .filter((c) => c.board_id === board.id && c.deleted_at === null)
      .sort((a, b) => a.position - b.position);
    const column =
      columns.find((c) => !c.is_done_column) ??
      (await createColumn(repos, board, columnTitles[0], columns));
    const card = await createCard(repos, column, title, cards, new Date(), {
      due_at: dueAt,
      // Ditulis di "Tugasku", jadi di tim pun langsung terlihat siapa yang mengerjakan.
      assignee_id: team ? me : null,
    });
    setFresh((ids) => [card.id, ...ids]);
  };

  const openIds = new Set(open.map((b) => b.id));
  const mine = cards.filter((c) => (c.assignee_id ?? c.user_id) === me);
  const lastUsed = cards
    .filter((c) => c.user_id === me && openIds.has(c.board_id))
    .reduce<RowOf<'cards'> | null>((a, b) => (a ? newest(a, b) : b), null);
  // Yang baru ditulis tetap di atas selama halaman ini dibuka; menurut tenggatnya ia bisa jatuh ke
  // bagian yang terlipat, dan terlihat seperti tidak tersimpan.
  const ordered = [
    ...fresh.flatMap((id) => tasks.filter((task) => task.card.id === id)),
    ...tasks.filter((task) => !fresh.includes(task.card.id)),
  ];
  const manyBoards =
    new Set(tasks.flatMap((task) => (openIds.has(task.board.id) ? [task.board.id] : []))).size > 1;
  const finished = mine.some((c) => c.completed_at !== null && (!team || c.space_id === spaceId));

  return (
    <>
      {readOnly ? (
        <p role="note" className="mb-6 rounded-md bg-secondary px-3.5 py-2.5 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <Section id="my-tasks-title" title={t('focus.tasks.mine')}>
          {readOnly ? null : (
            <QuickTask
              boards={open}
              boardId={lastUsed?.board_id ?? open[0]?.id ?? null}
              options={options}
              onAdd={add}
            />
          )}
          {ordered.length > 0 ? (
            <TaskList
              tasks={ordered}
              limit={wide ? 10 : 5}
              onComplete={complete}
              failed={failed}
              placeOf={(task) =>
                task.team && !team ? task.team : manyBoards ? task.board.title : null
              }
            />
          ) : (
            <p className="py-3 text-sm text-pretty text-muted-foreground">
              {t(
                finished
                  ? 'focus.tasks.allDone'
                  : readOnly
                    ? 'focus.tasks.emptyReader'
                    : 'focus.tasks.empty',
              )}
            </p>
          )}
        </Section>
        <BoardList
          boards={boards}
          cards={cards}
          cardSeconds={cardSeconds}
          onCreate={readOnly ? undefined : () => setCreating(true)}
        />
      </div>
      <BoardCreateSheet open={creating} onClose={() => setCreating(false)} onCreate={create} />
      <CardHost />
    </>
  );
}
