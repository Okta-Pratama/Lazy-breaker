import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useProfile } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { LoginSection } from '../components/LoginSection';
import { ProfileSection } from '../components/ProfileSection';
import { SignOutCard } from '../components/SignOutCard';

/** Pengaturan › Akun: nama, foto, email, kata sandi, dan keluar. */
export function Component() {
  const { t } = useTranslation();
  const profile = useProfile();
  return (
    <Page title={t('account.title')} description={t('account.description')} backTo="/settings">
      {profile ? (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <ProfileSection profile={profile} />
            <SignOutCard />
          </div>
          <LoginSection />
        </div>
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </Page>
  );
}
