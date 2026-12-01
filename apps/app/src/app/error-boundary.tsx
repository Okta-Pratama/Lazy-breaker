import { EmptyState } from '@lazy-breaker/ui';
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';

/** Dipakai sebagai `errorElement` di setiap rute fitur: error satu fitur tidak menjatuhkan app. */
export function RouteErrorFallback() {
  const error = useRouteError();
  const { t } = useTranslation();
  // Detail teknis hanya untuk developer; pengguna melihat pesan yang menenangkan (09 §7).
  console.error(error);
  return (
    <EmptyState
      icon={TriangleAlert}
      title={t('error.title')}
      description={t('error.description')}
      action={{ label: t('error.action'), onClick: () => window.location.reload() }}
    />
  );
}
