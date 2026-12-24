import { useTranslation } from 'react-i18next';
import { Page } from '@/shared/Page';
import { LoginSection } from '../components/LoginSection';
import { SignOutCard } from '../components/SignOutCard';

/** Pengaturan › Akun: email, kata sandi, dan keluar. */
export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('account.title')} description={t('account.description')} backTo="/settings">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <LoginSection />
        <SignOutCard />
      </div>
    </Page>
  );
}
