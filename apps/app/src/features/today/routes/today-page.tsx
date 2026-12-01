import { Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('today.title')}>
      <ComingSoon
        icon={Sun}
        title={t('today.emptyTitle')}
        description={t('today.emptyDescription')}
        actionLabel={t('today.action')}
        phase={3}
      />
    </Page>
  );
}
