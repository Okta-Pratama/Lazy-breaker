import type { CoachSettings } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { SettingsPage } from '@/shared/SettingsPage';
import { WeeklySettings } from '../components/WeeklySettings';
import { updateCoachSettings, useCoachReports, useCoachSettings } from '../lib/data';

/** Pengaturan › Saran mingguan (06). */
export function Component() {
  const { db, session } = useData();
  const profile = useProfile();
  const settings = useCoachSettings();
  const reports = useCoachReports();
  const repo = useRepository('user_settings');
  const change = (patch: Partial<CoachSettings>) => {
    if (repo && session) void updateCoachSettings(db, repo, session.userId, patch);
  };
  return (
    <SettingsPage section="coach">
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
    </SettingsPage>
  );
}
