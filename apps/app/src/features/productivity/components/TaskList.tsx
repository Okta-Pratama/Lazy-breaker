import { cn, ListRow, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { DoneToggle } from '@/shared/DoneToggle';
import { Fold } from '@/shared/Fold';
import { dueLabel } from '../lib/due-label';
import { useDayOptions } from '../lib/hooks';
import type { MyTask } from '../lib/use-my-tasks';
import { useNow } from '../lib/use-now';
import type { TaskListState } from '../lib/use-task-list';
import { useRunningSession } from '../lib/use-timer';
import { RunningClock } from './RunningClock';
import { StartCardButton } from './StartCardButton';

/**
 * Baris tugasku. Lingkarannya menyelesaikan, judulnya membuka detail di tempat (lihat `CardHost`),
 * jadi daftarnya tidak pernah ditinggalkan.
 */
export function TaskList({
  tasks,
  limit,
  onComplete,
  failed,
  placeOf,
  startable = false,
}: Omit<TaskListState, 'tasks' | 'complete'> & {
  tasks: MyTask[];
  /** Daftar pendek dulu; sisanya dibuka dengan satu ketukan (gaya-desain §1). */
  limit: number;
  onComplete: TaskListState['complete'];
  /** Papan atau timnya, bila tidak jelas dari halamannya. */
  placeOf: (task: MyTask) => string | null;
  /** Tombol ▶ di tiap baris; tidak di Hari Ini, yang daftarnya hanya untuk dibaca sekilas. */
  startable?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const options = useDayOptions();
  const now = useNow();
  const runningId = useRunningSession()?.card_id;
  if (!options) return null;
  // Menyembunyikan satu baris saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const hidden = showAll || tasks.length <= limit + 1 ? 0 : tasks.length - limit;

  return (
    <>
      <ul className="divide-y">
        {tasks.slice(0, tasks.length - hidden).map((task) => {
          const { card, status, doneColumn } = task;
          const done = card.completed_at !== null;
          const place = placeOf(task);
          const search = new URLSearchParams(params);
          search.set('card', card.id);
          return (
            <ListRow
              key={card.id}
              align="start"
              lead={
                doneColumn ? (
                  <DoneToggle
                    done={done}
                    label={t('focus.tasks.complete', { title: card.title })}
                    onToggle={() => {
                      if (!done) onComplete(task);
                    }}
                  />
                ) : (
                  ''
                )
              }
              title={
                <Link
                  to={{ search: search.toString() }}
                  replace
                  preventScrollReset
                  className={cn(ROW_LINK_CLASS, done && 'text-muted-foreground line-through')}
                >
                  {card.title}
                </Link>
              }
              note={
                card.due_at || place ? (
                  <>
                    {card.due_at ? (
                      <span
                        className={cn(
                          status === 'overdue' && !done && 'font-medium text-destructive',
                        )}
                      >
                        {dueLabel(card.due_at, now, options, i18n.language, t)}
                      </span>
                    ) : null}
                    {card.due_at && place ? ', ' : null}
                    {place}
                  </>
                ) : null
              }
              // Pembaca di tim tidak punya kolom tujuan, dan tidak memakai timer ruang (11 §3.1).
              trailing={startable && runningId === card.id ? <RunningClock /> : undefined}
              control={
                startable && !done && doneColumn && runningId !== card.id ? (
                  <StartCardButton card={card} />
                ) : undefined
              }
            />
          );
        })}
      </ul>
      {hidden > 0 ? (
        <Fold open={false} onToggle={() => setShowAll(true)} className="border-t">
          {t('today.showMore', { count: hidden })}
        </Fold>
      ) : null}
      {failed ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t('focus.tasks.failed')}
        </p>
      ) : null}
    </>
  );
}
