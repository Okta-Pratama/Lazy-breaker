import { Shapes } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('workspace.title')}>
      <ComingSoon
        icon={Shapes}
        title={t('workspace.emptyTitle')}
        description={t('workspace.emptyDescription')}
        actionLabel={t('workspace.action')}
        phase={5}
      />
    </Page>
  );
}
