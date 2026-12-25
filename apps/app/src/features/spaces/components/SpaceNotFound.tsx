import { EmptyState } from '@lazy-breaker/ui';
import { Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PAGE_CLASS } from '@/shared/Page';

/** Ruang yang dihapus, bukan milikku lagi, atau tautannya salah. */
export function SpaceNotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className={PAGE_CLASS}>
      <EmptyState
        icon={Users}
        title={t('spaces.detail.notFound')}
        description={t('spaces.detail.notFoundHint')}
        action={{ label: t('spaces.detail.back'), onClick: () => void navigate('/focus') }}
      />
    </div>
  );
}
