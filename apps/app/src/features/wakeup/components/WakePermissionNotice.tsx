import { useTranslation } from 'react-i18next';
import { useMeetingAlarms } from '@/app/data/meeting-alarms';
import { PermissionNotice } from '@/shared/PermissionNotice';
import { needsCamera } from '../lib/alarm-draft';
import { useWakeAlarms } from '../lib/hooks';
import { missingPermissions, useWakePermissions } from '../lib/use-wake-permissions';

/** Izin alarm yang belum ada (08 §3); hanya di HP dan hanya bila ada alarm menyala, termasuk rapat. */
export function WakePermissionNotice() {
  const { t } = useTranslation();
  const { permissions } = useWakePermissions();
  const alarms = useWakeAlarms();
  const meetings = Object.keys(useMeetingAlarms() ?? {}).length;
  const active = alarms?.filter((a) => a.is_enabled) ?? [];
  if (!permissions || active.length + meetings === 0) return null;
  const missing = missingPermissions(
    permissions,
    active.some((a) => needsCamera(a.challenges)),
  );
  if (missing.length === 0) return null;
  return (
    <PermissionNotice
      text={t(missing[0] === 'camera' ? 'wakeup.cameraMissing' : 'wakeup.permissionsMissing')}
      action={t('wakeup.fixPermissions')}
      to="/wakeup/setup"
    />
  );
}
