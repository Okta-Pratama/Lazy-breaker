import type { RowOf } from '@lazy-breaker/core';
import { Section, Skeleton } from '@lazy-breaker/ui';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import type { MySpace } from '@/features/spaces';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { useMediaQuery } from '@/shared/use-media-query';
import { createBoard, createCard, createColumn } from '../lib/board-actions';
import { useAllCards, useBoardRepos, useBoards, useDayOptions } from '../lib/hooks';
import { useTaskViewStore, type TaskShow } from '../lib/task-view-store';
import { useTaskList } from '../lib/use-task-list';
import { CardHost } from './CardHost';
import { QuickTask, type NewTask } from './QuickTask';
import { SpaceBoard } from './SpaceBoard';
import { TaskList } from './TaskList';
import { TimerPanel } from './TimerPanel';
import { TodayFocus } from './TodayFocus';

const newest = (a: RowOf<'cards'>, b: RowOf<'cards'>) => (a.created_at > b.created_at ? a : b);

/**
 * Tab "Tugas": timer di atas, lalu tugasnya sebagai daftar atau papan, supaya memilih tugas dan
 * mengerjakannya terjadi di satu layar (About #243). `mine` = Ruang Pribadi.
 */
export function TasksPanel({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  const show = useTaskViewStore((s) => s.show);
  const setShow = useTaskViewStore((s) => s.setShow);
  const lead = (
    <ChoiceGroup<TaskShow>
      name="task-show"
      legend={t('focus.show.label')}
      variant="tabs"
      value={show}
      onChange={setShow}
      options={[
        { value: 'list', labelKey: 'focus.show.list' },
        { value: 'board', labelKey: 'focus.show.board' },
      ]}
    />
  );
  return (
    <div className="flex flex-col gap-6">
      <TimerPanel />
      {show === 'board' ? (
        <div className="flex min-w-0 flex-col gap-10">
          <div className="min-w-0">
            <SpaceBoard mine={mine} lead={lead} />
          </div>
          <TodayFocus />
        </div>
      ) : (
        <MyTasks spaceId={mine.space.id} lead={lead} />
      )}
    </div>
  );
}

/** Semua tugasku, juga yang ditugaskan kepadaku di tim; yang ditulis di sini masuk papan pribadi. */
function MyTasks({ spaceId, lead }: { spaceId: string; lead: ReactNode }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const boards = useBoards(spaceId);
  const cards = useAllCards();
  const options = useDayOptions();
  const repos = useBoardRepos();
  const { tasks, complete, failed } = useTaskList({ pick: 'open' });
  const wide = useMediaQuery('(min-width: 1024px)');
  const [fresh, setFresh] = useState<readonly string[]>([]);

  if (!boards || !cards || !tasks || !options || !session) {
    return <Skeleton className="h-32 w-full" aria-busy="true" />;
  }

  const me = session.userId;
  const open = boards.filter((b) => !b.is_archived);

  const add = async ({ title, dueAt, boardId }: NewTask) => {
    if (!repos) return;
    const todo = t('focus.defaultColumns.todo');
    const board =
      open.find((b) => b.id === boardId) ??
      (await createBoard(repos, { title: t('focus.defaultBoard'), spaceId, existing: boards }, [
        todo,
        t('focus.defaultColumns.doing'),
        t('focus.defaultColumns.done'),
      ]));
    const columns = (await db.rows('board_columns').where('space_id').equals(spaceId).toArray())
      .filter((c) => c.board_id === board.id && c.deleted_at === null)
      .sort((a, b) => a.position - b.position);
    const column =
      columns.find((c) => !c.is_done_column) ?? (await createColumn(repos, board, todo, columns));
    const card = await createCard(repos, column, title, cards, new Date(), { due_at: dueAt });
    setFresh((ids) => [card.id, ...ids]);
  };

  const openIds = new Set(open.map((b) => b.id));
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
  const finished = cards.some(
    (c) => (c.assignee_id ?? c.user_id) === me && c.completed_at !== null,
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
      <Section id="my-tasks-title" title={t('focus.tasks.mine')} action={lead}>
        <QuickTask
          boards={open}
          boardId={lastUsed?.board_id ?? open[0]?.id ?? null}
          options={options}
          onAdd={add}
        />
        {ordered.length > 0 ? (
          <TaskList
            tasks={ordered}
            limit={wide ? 10 : 5}
            onComplete={complete}
            failed={failed}
            startable
            placeOf={(task) => task.team ?? (manyBoards ? task.board.title : null)}
          />
        ) : (
          <p className="py-3 text-sm text-pretty text-muted-foreground">
            {t(finished ? 'focus.tasks.allDone' : 'focus.tasks.empty')}
          </p>
        )}
      </Section>
      <TodayFocus />
      <CardHost />
    </div>
  );
}
