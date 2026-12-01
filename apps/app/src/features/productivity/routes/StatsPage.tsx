import { ChartColumn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('focus.statsTitle')}>
      <ComingSoon
        icon={ChartColumn}
        title={t('focus.statsEmptyTitle')}
        description={t('focus.statsEmptyDescription')}
        actionLabel={t('focus.statsAction')}
        phase={4}
      />
    </Page>
  );
}
