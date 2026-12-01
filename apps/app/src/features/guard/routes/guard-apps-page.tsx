import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/platform-context';
import { Page, SubPage, UnsupportedOnPlatform } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  const { kind, capabilities } = usePlatform();
  if (!capabilities.appGuard) {
    return (
      <Page title={t('guard.appsTitle')}>
        <UnsupportedOnPlatform feature={t('guard.title')} />
      </Page>
    );
  }
  return <SubPage title={t('guard.appsTitle')} phase={kind === 'desktop' ? 7 : 6} />;
}
