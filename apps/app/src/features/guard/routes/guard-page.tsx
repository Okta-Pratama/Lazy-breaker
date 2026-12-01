import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/platform-context';
import { ComingSoon, Page, UnsupportedOnPlatform } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  const { kind, capabilities } = usePlatform();
  return (
    <Page title={t('guard.title')}>
      {capabilities.appGuard ? (
        <ComingSoon
          icon={ShieldCheck}
          title={t('guard.emptyTitle')}
          description={t('guard.emptyDescription')}
          actionLabel={t('guard.action')}
          phase={kind === 'desktop' ? 7 : 6}
        />
      ) : (
        <UnsupportedOnPlatform feature={t('guard.title')} />
      )}
    </Page>
  );
}
