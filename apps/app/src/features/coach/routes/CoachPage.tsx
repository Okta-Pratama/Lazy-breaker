import type { CoachSettings } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile, useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { useBackTo, type BackState } from '@/shared/use-back-to';
import { OwlPicture } from '@/shared/pictures/OwlPicture';
import { ConsentScreen } from '../components/ConsentScreen';
import { WeeklyReports } from '../components/WeeklyReports';
import { updateCoachSettings, useCoachReports, useCoachSettings } from '../lib/data';

const BACK: BackState = { back: '/coach' };

/** Saran mingguan (04 §7): laporan terbaru, atau layar persetujuan sebelum dinyalakan. */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/focus/stats');
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const settings = useCoachSettings();
  const reports = useCoachReports();
  const profile = useProfile();
  // Ditunggu semuanya: tombol yang tampil lebih dulu dari datanya tidak akan bereaksi saat ditekan.
  const loaded =
    settings && reports && profile
      ? {
          settings,
          reports,
          options: { timeZone: profile.timezone, dayStart: profile.day_start_time },
        }
      : null;
  // Laporan lama tetap bisa dibaca walaupun sarannya sudah dimatikan.
  const asking = loaded && !loaded.settings.coach.enabled && loaded.reports.length === 0;

  const enable = (choice: Partial<CoachSettings>) => {
    if (repo && session)
      void updateCoachSettings(db, repo, session.userId, { enabled: true, ...choice });
  };

  return (
    <Page
      picture={<OwlPicture />}
      title={t('coach.title')}
      backTo={backTo}
      actions={
        loaded && !asking ? (
          <Button asChild variant="ghost" size="icon" className="-mr-3">
            <Link
              to="/settings/coach"
              state={BACK}
              aria-label={t('settings.open', { name: t('settings.sections.coach') })}
            >
              <Settings2 aria-hidden="true" strokeWidth={1.75} />
            </Link>
          </Button>
        ) : undefined
      }
    >
      {!loaded ? (
        <Skeleton className="h-48 w-full rounded-xl" aria-busy="true" />
      ) : asking ? (
        <ConsentScreen onEnable={enable} />
      ) : (
        <WeeklyReports {...loaded} />
      )}
    </Page>
  );
}
