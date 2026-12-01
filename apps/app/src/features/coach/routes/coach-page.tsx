import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('coach.title')}>
      <ComingSoon
        icon={Sparkles}
        title={t('coach.emptyTitle')}
        description={t('coach.emptyDescription')}
        actionLabel={t('coach.action')}
        phase={9}
      />
    </Page>
  );
}
