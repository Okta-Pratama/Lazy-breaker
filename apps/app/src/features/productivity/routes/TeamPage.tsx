import { Skeleton } from '@lazy-breaker/ui';
import { useParams } from 'react-router';
import { SpaceNotFound, useMySpace } from '@/features/spaces';
import { PAGE_CLASS } from '@/shared/Page';
import { TeamHome } from '../components/TeamHome';

/** `/spaces/:id`: semua milik satu tim, yaitu tugas, rapat, buku, dan anggotanya (About #244). */
export function Component() {
  const { spaceId } = useParams();
  const mine = useMySpace(spaceId);
  if (mine === undefined) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="mt-5 h-40 w-full" />
      </div>
    );
  }
  if (mine === null || mine.kind === 'personal') return <SpaceNotFound />;
  // `key`: saringan dan isian milik tim sebelumnya tidak terbawa ke tim lain.
  return <TeamHome key={mine.space.id} mine={mine} />;
}
