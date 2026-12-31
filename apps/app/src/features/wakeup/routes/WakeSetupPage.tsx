import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { Page, UnsupportedOnPlatform } from '@/shared/Page';
import { AlarmPicture } from '@/shared/pictures/AlarmPicture';
import { WakeSetup } from '../components/WakeSetup';
import { useWakePermissions } from '../lib/use-wake-permissions';

const HOME = '/guard';

/** Izin alarm satu per satu: dijelaskan dulu, baru layar Androidnya dibuka (CLAUDE.md §9, 08 §3). */
export function Component() {
  const { t } = useTranslation();
  const { wakeAlarm } = usePlatform();
  const { permissions, open } = useWakePermissions();

  if (!wakeAlarm.isSupported()) {
    return (
      <Page picture={<AlarmPicture />} title={t('wakeup.setup.title')} backTo={HOME}>
        <UnsupportedOnPlatform feature={t('wakeup.title')} capability="wakeUp" />
      </Page>
    );
  }
  if (!permissions) {
    return (
      <Page picture={<AlarmPicture />} title={t('wakeup.setup.title')} backTo={HOME}>
        <Skeleton className="h-64 w-full max-w-xl" />
      </Page>
    );
  }
  return <WakeSetup permissions={permissions} open={open} />;
}
