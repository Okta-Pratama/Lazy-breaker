import { useTranslation } from 'react-i18next';
import { PermissionNotice } from '@/shared/PermissionNotice';
import type { DeviceLock } from '../lib/use-device-lock';

/** Kunci yang tidak bekerja di perangkat ini, beserta satu tombol untuk membereskannya. */
export function LockNotice({ state, turnOn }: Pick<DeviceLock, 'state' | 'turnOn'>) {
  const { t } = useTranslation();
  if (state === null || state === 'on') return null;
  if (state === 'noPermission') {
    return (
      <PermissionNotice
        text={t('guard.permissionLost.description')}
        action={t('guard.permissionLost.action')}
        to="/guard/setup"
      />
    );
  }
  return (
    <PermissionNotice
      text={t(`guard.lock.${state}`)}
      action={t('guard.lock.turnOn')}
      onClick={turnOn}
    />
  );
}
