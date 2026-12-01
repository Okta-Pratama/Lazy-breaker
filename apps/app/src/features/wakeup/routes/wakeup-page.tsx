import { AlarmClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/platform-context';
import { ComingSoon, Page, UnsupportedOnPlatform } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  const { capabilities } = usePlatform();
  return (
    <Page title={t('wakeup.title')}>
      {capabilities.wakeUp ? (
        <ComingSoon
          icon={AlarmClock}
          title={t('wakeup.emptyTitle')}
          description={t('wakeup.emptyDescription')}
          actionLabel={t('wakeup.action')}
          phase={8}
        />
      ) : (
        <UnsupportedOnPlatform feature={t('wakeup.title')} />
      )}
    </Page>
  );
}
