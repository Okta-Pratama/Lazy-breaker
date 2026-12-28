import { EmptyState } from '@lazy-breaker/ui';
import { ChartColumn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useTimerStore } from '../lib/timer-store';

/** Belum pernah mencatat: jelaskan isi halamannya, dan ajak mulai dari sini. */
export function StatsIntro() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const requestStart = useTimerStore((s) => s.requestStart);
  return (
    <EmptyState
      className="py-6"
      icon={ChartColumn}
      title={t('focus.stats.emptyTitle')}
      description={t('focus.stats.emptyDescription')}
      action={{
        label: t('focus.timer.startFree'),
        onClick: () => {
          requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false });
          void navigate('/focus?view=boards');
        },
      }}
    />
  );
}
