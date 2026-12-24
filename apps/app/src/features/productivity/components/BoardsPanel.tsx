import { can } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import type { ActiveSpace } from '@/features/spaces';
import { useAllCards, useBoards, useDayOptions } from '../lib/hooks';
import { useCardSeconds } from '../lib/use-card-seconds';
import { BoardList } from './BoardList';

/** Tab "Tugas": papan tugas di ruang aktif. */
export function BoardsPanel({ active }: { active: ActiveSpace }) {
  const spaceId = active.space.id;
  // Hasil kueri ruang sebelumnya masih terpakai sesaat setelah berganti ruang; saring lagi supaya
  // papan ruang lain tidak sempat tampil.
  const boards = useBoards(spaceId)?.filter((b) => b.space_id === spaceId);
  const cards = useAllCards();
  const cardSeconds = useCardSeconds();
  const options = useDayOptions();
  if (!boards || !cards || !options) {
    return <Skeleton className="h-32 w-full" aria-busy="true" />;
  }
  return (
    <BoardList
      boards={boards}
      cards={cards}
      cardSeconds={cardSeconds}
      timeZone={options.timeZone}
      spaceId={spaceId}
      readOnly={!can(active.role, 'edit_content', active.kind)}
    />
  );
}
