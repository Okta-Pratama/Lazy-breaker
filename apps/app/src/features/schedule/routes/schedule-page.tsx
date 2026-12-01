import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ComingSoon, Page } from '@/shared/page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('schedule.title')}>
      <ComingSoon
        icon={CalendarDays}
        title={t('schedule.emptyTitle')}
        description={t('schedule.emptyDescription')}
        actionLabel={t('schedule.action')}
        phase={3}
      />
    </Page>
  );
}
