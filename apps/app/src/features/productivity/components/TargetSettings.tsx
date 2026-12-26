import { Section, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { updateProductivitySettings, useProductivitySettings } from '../lib/settings';
import { TargetLength } from './TargetLength';

/** Target tiap hari di Pengaturan › Perkembangan; target per jenis diatur di halamannya. */
export function TargetSettings() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const settings = useProductivitySettings();
  if (!settings) return <Skeleton className="h-28 w-full" aria-busy="true" />;
  const target = settings.dailyTargetMinutes;
  return (
    <Section id="target-settings" title={t('focus.stats.targets')}>
      <div className="mt-4 flex flex-col gap-2">
        <TargetLength
          period="daily"
          label={t('focus.stats.dailyTarget')}
          value={target}
          saved={target}
          onChange={(dailyTargetMinutes) => {
            if (repo && session)
              void updateProductivitySettings(db, repo, session.userId, { dailyTargetMinutes });
          }}
        />
        <p className="text-sm text-muted-foreground">
          {t('focus.stats.targetPerType')}{' '}
          <Link
            to="/focus/stats"
            className="font-medium text-foreground underline underline-offset-4"
          >
            {t('nav.stats')}
          </Link>
          .
        </p>
      </div>
    </Section>
  );
}
