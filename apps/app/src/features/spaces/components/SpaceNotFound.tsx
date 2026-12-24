import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Page } from '@/shared/Page';

/** Ruang yang dihapus, bukan milikku lagi, atau tautannya salah. */
export function SpaceNotFound() {
  const { t } = useTranslation();
  return (
    <Page title={t('spaces.title')} backTo="/focus">
      <p role="alert">{t('spaces.detail.notFound')}</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/focus">{t('spaces.detail.back')}</Link>
      </Button>
    </Page>
  );
}
