import { Skeleton } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { SettingsPage } from '@/shared/SettingsPage';
import { useOnline } from '@/shared/use-online';
import { UserAccess } from '../components/UserAccess';
import { UserHead } from '../components/UserHead';
import { UserHistory } from '../components/UserHistory';
import { UserNumbers } from '../components/UserNumbers';
import { UserQuotaForm } from '../components/UserQuotaForm';
import { USERS_KEY } from '../lib/keys';

/** Rincian satu akun, hanya untuk admin aplikasi. */
export function Component() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const { admin } = useData();
  const online = useOnline();
  const isAdmin = useIsAppAdmin();
  const query = useQuery({
    queryKey: [...USERS_KEY, 'one', id],
    queryFn: () => admin.user(id),
    enabled: online,
    retry: false,
  });
  // Bukan admin: halamannya dianggap tidak ada.
  if (query.isError && online && !isAdmin) return <Navigate to="/settings" replace />;
  const user = query.data;
  const quota = user?.quota;
  return (
    <SettingsPage
      section="users"
      title={user?.name ?? t('settings.sections.users')}
      {...(user ? { head: <UserHead user={user} /> } : {})}
    >
      {user ? (
        <>
          <UserNumbers user={user} />
          {/* `key`: setelah disimpan, isiannya mulai lagi dari yang tersimpan. */}
          <UserQuotaForm
            key={quota ? `${String(quota.photosPerDay)}-${String(quota.messagesPerDay)}` : 'shared'}
            user={user}
          />
          <UserAccess user={user} />
          <UserHistory user={user} />
        </>
      ) : user === null ? (
        <p>{t('users.gone')}</p>
      ) : query.isError || !online ? (
        <p>{t(online ? 'users.loadFailed' : 'users.offline')}</p>
      ) : (
        <Skeleton className="h-80 w-full" />
      )}
    </SettingsPage>
  );
}
