import { Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('focus.title')}>
      <ComingSoon
        icon={Target}
        title={t('focus.emptyTitle')}
        description={t('focus.emptyDescription')}
        actionLabel={t('focus.action')}
        phase={4}
      />
    </Page>
  );
}
