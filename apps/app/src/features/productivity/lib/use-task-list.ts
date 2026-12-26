import { useState } from 'react';
import { useMoveTo } from './use-move-to';
import { useMyTasks, type MyTask, type MyTasksOptions } from './use-my-tasks';

/** Cukup lama untuk melihat tandanya, cukup singkat supaya daftarnya tidak terasa menunggu. */
const LEAVE_MS = 700;

export interface TaskListState {
  /** `null` = masih memuat. */
  tasks: MyTask[] | null;
  complete: (task: MyTask) => void;
  failed: boolean;
}

/** Daftar tugasku yang bisa diselesaikan di tempat, tanpa membuka papannya. */
export function useTaskList(options: MyTasksOptions): TaskListState {
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const tasks = useMyTasks(leaving, options);
  const moveTo = useMoveTo();

  const complete = ({ card, doneColumn }: MyTask) => {
    if (!doneColumn) return;
    setFailed(false);
    setLeaving((ids) => new Set(ids).add(card.id));
    moveTo(card, doneColumn).catch((error: unknown) => {
      console.error('Tugas gagal diselesaikan', error);
      setFailed(true);
    });
    setTimeout(
      () => setLeaving((ids) => new Set([...ids].filter((id) => id !== card.id))),
      LEAVE_MS,
    );
  };
  return { tasks, complete, failed };
}
