import type { MySpace } from '@/features/spaces';
import { SpaceBoard } from './SpaceBoard';
import { TimerPanel } from './TimerPanel';
import { TodayFocus } from './TodayFocus';

/**
 * Tab "Tugas": timer, satu baris tulis cepat, lalu papannya. Dulu daftar dan papan dua tampilan
 * untuk tugas yang sama (About #243); sekarang satu (About #257). `mine` = Ruang Pribadi.
 */
export function TasksPanel({ mine }: { mine: MySpace }) {
  return (
    <div className="flex flex-col gap-6">
      <TimerPanel />
      <div className="flex min-w-0 flex-col gap-10">
        <div className="min-w-0">
          <SpaceBoard mine={mine} />
        </div>
        <TodayFocus />
      </div>
    </div>
  );
}
