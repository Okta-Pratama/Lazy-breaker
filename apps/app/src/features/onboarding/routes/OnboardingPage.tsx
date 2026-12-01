import { Hand } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('onboarding.title')}>
      <ComingSoon
        icon={Hand}
        title={t('onboarding.emptyTitle')}
        description={t('onboarding.emptyDescription')}
        actionLabel={t('onboarding.action')}
        phase={1}
      />
    </Page>
  );
}
