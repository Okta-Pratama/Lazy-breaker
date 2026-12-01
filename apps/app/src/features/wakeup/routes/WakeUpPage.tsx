import { AlarmClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { ComingSoon, Page, UnsupportedOnPlatform } from '@/shared/Page';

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
        <UnsupportedOnPlatform feature={t('wakeup.title')} capability="wakeUp" />
      )}
    </Page>
  );
}
