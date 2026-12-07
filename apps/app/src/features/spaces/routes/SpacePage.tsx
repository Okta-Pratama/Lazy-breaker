import { Button, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { SpaceDetail } from '../components/SpaceDetail';
import { useMySpace } from '../lib/hooks';

/** `/spaces/:id`: anggota & peran, undangan, pengaturan, keluar, pindah kepemilikan, hapus. */
export function Component() {
  const { t } = useTranslation();
  const { spaceId } = useParams();
  const mine = useMySpace(spaceId);

  if (mine === undefined) {
    return (
      <div className={`${PAGE_CLASS} max-w-3xl`} aria-busy="true">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="mt-5 h-40 w-full" />
      </div>
    );
  }
  if (mine === null || mine.kind === 'personal') {
    return (
      <div className={`${PAGE_CLASS} max-w-3xl`}>
        <PageHeader title={t('spaces.title')} backTo="/spaces" />
        <p role="alert" className="mt-5">
          {t('spaces.detail.notFound')}
        </p>
        <Button asChild variant="outline" className="mt-3">
          <Link to="/spaces">{t('spaces.detail.back')}</Link>
        </Button>
      </div>
    );
  }
  return <SpaceDetail mine={mine} />;
}
