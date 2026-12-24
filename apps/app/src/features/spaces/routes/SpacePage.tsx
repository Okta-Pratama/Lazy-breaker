import { Skeleton } from '@lazy-breaker/ui';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PAGE_CLASS } from '@/shared/Page';
import { SpaceNotFound } from '../components/SpaceNotFound';
import { useActiveSpaceStore } from '../lib/active-space-store';
import { useMySpace } from '../lib/hooks';

/**
 * `/spaces/:id`: jadikan ruang ini aktif lalu buka tab Tim di Produktif. Dipertahankan untuk tautan
 * yang sudah beredar, notifikasi, dan selesai menerima undangan (About #166).
 */
export function Component() {
  const { spaceId } = useParams();
  const navigate = useNavigate();
  const mine = useMySpace(spaceId);
  const setActiveSpace = useActiveSpaceStore((s) => s.setActiveSpace);
  const teamId = mine?.kind === 'team' ? mine.space.id : undefined;

  useEffect(() => {
    if (!teamId) return;
    setActiveSpace(teamId);
    void navigate('/focus?view=team', { replace: true });
  }, [teamId, setActiveSpace, navigate]);

  if (mine === undefined || teamId) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="mt-5 h-40 w-full" />
      </div>
    );
  }
  return <SpaceNotFound />;
}
