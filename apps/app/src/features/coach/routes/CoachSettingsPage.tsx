import type { CoachSettings } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { CoachSettingsCard } from '../components/CoachSettingsCard';
import { OptInCard } from '../components/OptInCard';
import { updateCoachSettings, useCoachSettings } from '../lib/data';

/** `/settings/coach`: sebelum pernah aktif tetap lewat layar persetujuan (04 §7). */
export function Component() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const settings = useCoachSettings();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  const change = (patch: Partial<CoachSettings>) => {
    if (repo && userId) void updateCoachSettings(db, repo, userId, patch);
  };
  return (
    <Page title={t('coach.settings.title')} backTo="/settings">
      {settings ? (
        settings.coach.enabled ? (
          <CoachSettingsCard settings={settings.coach} onChange={change} />
        ) : (
          <OptInCard onEnable={(choice) => change({ enabled: true, ...choice })} />
        )
      ) : null}
    </Page>
  );
}
