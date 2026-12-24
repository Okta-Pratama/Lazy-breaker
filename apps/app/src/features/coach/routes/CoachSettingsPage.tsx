import type { CoachSettings } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { TargetSettings } from '@/features/productivity';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { CoachSettingsCard } from '../components/CoachSettingsCard';
import { OptInCard } from '../components/OptInCard';
import { updateCoachSettings, useCoachSettings } from '../lib/data';

/** Pengaturan › Perkembangan: target dan AI Coach. Sebelum pernah aktif tetap lewat layar persetujuan (04 §7). */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/settings');
  const { db, session } = useData();
  const settings = useCoachSettings();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  const change = (patch: Partial<CoachSettings>) => {
    if (repo && userId) void updateCoachSettings(db, repo, userId, patch);
  };
  return (
    <Page title={t('nav.stats')} backTo={backTo}>
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <TargetSettings />
        </Suspense>
        {settings ? (
          settings.coach.enabled ? (
            <CoachSettingsCard settings={settings.coach} onChange={change} />
          ) : (
            <OptInCard onEnable={(choice) => change({ enabled: true, ...choice })} />
          )
        ) : null}
      </div>
    </Page>
  );
}
