import { useTranslation } from 'react-i18next';
import { SubPage } from '@/shared/page';

export function NewSchedulePage() {
  const { t } = useTranslation();
  return <SubPage title={t('schedule.newTitle')} phase={3} />;
}

export function ScheduleDetailPage() {
  const { t } = useTranslation();
  return <SubPage title={t('schedule.detailTitle')} phase={3} />;
}

export function RoutinePage() {
  const { t } = useTranslation();
  return <SubPage title={t('schedule.routineTitle')} phase={3} />;
}
