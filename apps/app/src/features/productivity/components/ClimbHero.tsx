import type { ReactNode } from 'react';
import { useDayTasks } from '../lib/use-day-tasks';
import { useRunningSession } from '../lib/use-timer';
import { MountainScene } from './MountainScene';

/**
 * Puncak tab Tugas, milik pribadi dan tim: tulisannya di kiri, gunungnya di kanan, tanpa kotak
 * (About #273). Di HP gunungnya di bawah tulisan.
 */
export function ClimbHero({ spaceId, children }: { spaceId?: string; children: ReactNode }) {
  const tasks = useDayTasks(spaceId);
  const running = useRunningSession();
  const done = tasks?.done.length ?? 0;
  return (
    <div className="flex flex-col gap-x-8 gap-y-3 border-peak-ground sm:flex-row sm:items-end sm:justify-between sm:border-b-[3px]">
      <div className="min-w-0 flex-1 sm:pb-8">{children}</div>
      <MountainScene
        done={done}
        total={done + (tasks?.open.length ?? 0)}
        camping={Boolean(running)}
        className="w-full shrink-0 sm:-mb-1.5 sm:w-[52%] sm:max-w-[36rem]"
      />
    </div>
  );
}
