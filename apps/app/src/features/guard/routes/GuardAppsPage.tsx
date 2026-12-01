import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { Page, SubPage, UnsupportedOnPlatform } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  const { kind, capabilities } = usePlatform();
  if (!capabilities.appGuard) {
    return (
      <Page title={t('guard.appsTitle')}>
        <UnsupportedOnPlatform feature={t('guard.title')} capability="appGuard" />
      </Page>
    );
  }
  return <SubPage title={t('guard.appsTitle')} phase={kind === 'desktop' ? 7 : 6} />;
}
