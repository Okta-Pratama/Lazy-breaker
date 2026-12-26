import type { CoachSettings } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { TargetSettings } from '@/features/productivity';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { WeeklySettings } from '../components/WeeklySettings';
import { updateCoachSettings, useCoachReports, useCoachSettings } from '../lib/data';

/** Pengaturan Perkembangan: target tiap hari dan saran mingguan. */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/settings');
  const { db, session } = useData();
  const profile = useProfile();
  const settings = useCoachSettings();
  const reports = useCoachReports();
  const repo = useRepository('user_settings');
  const change = (patch: Partial<CoachSettings>) => {
    if (repo && session) void updateCoachSettings(db, repo, session.userId, patch);
  };
  return (
    <Page title={t('coach.settings.title')} backTo={backTo}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
        <Suspense fallback={<Skeleton className="h-28 w-full" />}>
          <TargetSettings />
        </Suspense>
        {settings && reports && profile ? (
          <WeeklySettings
            settings={settings.coach}
            options={{ timeZone: profile.timezone, dayStart: profile.day_start_time }}
            reported={reports.map((r) => r.periodStart)}
            onChange={change}
          />
        ) : (
          <Skeleton className="h-28 w-full" />
        )}
      </div>
    </Page>
  );
}
