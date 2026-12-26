import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useGuardSettings } from '@/app/data/guard-settings';
import { usePlatform } from '@/app/use-platform';
import { useScheduleContext } from '@/features/schedule';
import { AlarmSettings } from '@/features/wakeup';
import { Page } from '@/shared/Page';
import { useBackTo, type BackState } from '@/shared/use-back-to';
import { AlwaysAllowed } from '../components/AlwaysAllowed';
import { DeviceLockRows } from '../components/DeviceLockRows';
import { EmergencySettings } from '../components/EmergencySettings';
import { LeisureSettings } from '../components/LeisureSettings';
import { NightLockSettings } from '../components/NightLockSettings';
import { useDeviceId, useGuardRows } from '../lib/use-guard-data';
import { useSaveGuard } from '../lib/use-save-guard';

const BACK: BackState = { back: '/settings/guard' };

/** Pengaturan Alarm & Kunci (04 §2, 08 §6): dipilih dari daftar dan langsung tersimpan. */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/settings');
  const native = usePlatform().guard.isSupported();
  const settings = useGuardSettings();
  const rows = useGuardRows();
  const deviceId = useDeviceId();
  const ctx = useScheduleContext();
  const save = useSaveGuard();

  return (
    <Page title={t('guard.settings.title')} backTo={backTo}>
      {settings && rows && deviceId && ctx ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
          <div className="flex min-w-0 flex-col gap-10">
            <AlarmSettings />
            {native ? (
              <DeviceLockRows
                limited={rows.apps.filter((a) => a.is_limited && a.device_id === deviceId).length}
                penalty={settings.penalty.guardOff}
                back={BACK}
              />
            ) : null}
            <LeisureSettings settings={settings} onSave={(patch) => void save(patch)} />
          </div>
          <div className="flex min-w-0 flex-col gap-10">
            <NightLockSettings
              lock={settings.lazyLock}
              dailyTargetMinutes={ctx.productivity.dailyTargetMinutes}
              onSave={(patch) => void save(patch)}
            />
            <EmergencySettings
              emergency={settings.emergency}
              costMultiplier={settings.penalty.emergencyMultiplier}
              onSave={(patch) => void save(patch)}
            />
            <AlwaysAllowed
              settings={settings}
              names={new Map(rows.apps.map((a) => [a.app_id, a.display_name]))}
              onSave={save}
            />
          </div>
        </div>
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </Page>
  );
}
