import { useTranslation } from 'react-i18next';
import { DueCards, TodayProgress } from '@/features/productivity';
import { TodaySchedule } from '@/features/schedule';
import { Page } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return (
    <Page title={t('today.title')}>
      <TodaySchedule />
      <TodayProgress />
      <DueCards />
    </Page>
  );
}
