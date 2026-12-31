import { Skeleton } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { SettingsPage } from '@/shared/SettingsPage';
import { useOnline } from '@/shared/use-online';
import { Limits } from '../components/Limits';
import { SUMMARY_KEY } from '../lib/summary-key';

/** Pengaturan › Jatah Asisten, hanya untuk admin aplikasi. Servernya memeriksa sendiri. */
export function Component() {
  const { t } = useTranslation();
  const { assistant } = useData();
  const online = useOnline();
  const isAdmin = useIsAppAdmin();
  const query = useQuery({
    queryKey: SUMMARY_KEY,
    queryFn: () => assistant.summary(),
    enabled: online,
    retry: false,
  });
  // Bukan admin: halamannya dianggap tidak ada.
  if (query.isError && online && !isAdmin) return <Navigate to="/settings" replace />;
  return (
    <SettingsPage section="limits" description={t('assistant.limits.description')}>
      {query.data ? (
        <Limits key={query.dataUpdatedAt} summary={query.data} />
      ) : query.isError || !online ? (
        <p>{t(online ? 'assistant.limits.failed' : 'assistant.limits.offline')}</p>
      ) : (
        <Skeleton className="h-60 w-full" />
      )}
    </SettingsPage>
  );
}
