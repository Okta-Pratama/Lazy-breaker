import { Skeleton } from '@lazy-breaker/ui';
import { useParams } from 'react-router';
import { PAGE_CLASS } from '@/shared/Page';
import { SpaceDetail } from '../components/SpaceDetail';
import { SpaceNotFound } from '../components/SpaceNotFound';
import { useMySpace } from '../lib/hooks';

/** `/spaces/:id/settings`: nama & warna, peran anggota, keluar, pindah kepemilikan, hapus. */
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
  return <SpaceDetail mine={mine} />;
}
