import type { WakePermissions, WakePermissionType } from '@lazy-breaker/platform';
import { useCallback, useEffect, useState } from 'react';
import { usePlatform } from '@/app/use-platform';

/** Izin yang diminta lewat jendela kecil, tanpa meninggalkan aplikasi. */
export const DIALOG_PERMISSIONS: ReadonlySet<WakePermissionType> = new Set([
  'notifications',
  'camera',
]);

/**
 * Izin alarm di HP ini, dibaca ulang saat pengguna kembali dari layar pengaturan Android. `null` =
 * belum terbaca, atau bukan Android.
 */
export function useWakePermissions(): {
  permissions: WakePermissions | null;
  open: (type: WakePermissionType) => void;
} {
  const { wakeAlarm } = usePlatform();
  const [permissions, setPermissions] = useState<WakePermissions | null>(null);
  const refresh = useCallback(() => {
    if (!wakeAlarm.isSupported()) return;
    wakeAlarm.getPermissionStatus().then(setPermissions, () => undefined);
  }, [wakeAlarm]);

  useEffect(() => {
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refresh]);

  const open = useCallback(
    (type: WakePermissionType) => {
      wakeAlarm.openPermissionSettings(type).then(
        // Jendela kecil tidak membuat aplikasi tersembunyi, jadi hasilnya dibaca begitu ditutup.
        () => (DIALOG_PERMISSIONS.has(type) ? refresh() : undefined),
        () => undefined,
      );
    },
    [wakeAlarm, refresh],
  );
  return { permissions, open };
}

/** Izin yang belum ada dan membuat alarm terlambat atau tidak tampil. */
export function missingPermissions(
  permissions: WakePermissions,
  /** Ada alarm yang dimatikan dengan wajah. */
  camera: boolean,
): WakePermissionType[] {
  const types: WakePermissionType[] = ['exactAlarm', 'fullScreenIntent', 'notifications'];
  if (camera) types.push('camera');
  return types.filter((type) => !permissions[type]);
}
