import type { GuardPermissions, Platform, WakePermissions } from '@lazy-breaker/platform';
import { useCallback, useEffect, useState } from 'react';
import { usePlatform } from '@/app/use-platform';

export type PhonePermission =
  | 'notifications'
  | 'exactAlarm'
  | 'fullScreenIntent'
  | 'camera'
  | 'usageAccess'
  | 'overlay'
  | 'battery'
  | 'doNotDisturb';

/** Dikelompokkan menurut fitur yang tidak jalan tanpanya. */
export const PERMISSION_GROUPS: { key: string; items: readonly PhonePermission[] }[] = [
  { key: 'alarm', items: ['notifications', 'exactAlarm', 'fullScreenIntent', 'camera'] },
  { key: 'lock', items: ['usageAccess', 'overlay', 'battery'] },
  { key: 'silence', items: ['doNotDisturb'] },
];

export interface PhonePermissions {
  granted: Record<PhonePermission, boolean>;
  count: number;
  total: number;
}

function summarize(
  guard: GuardPermissions | null,
  wake: WakePermissions | null,
  doNotDisturb: boolean | null,
): PhonePermissions {
  const granted: Record<PhonePermission, boolean> = {
    notifications: guard?.notifications ?? wake?.notifications ?? false,
    exactAlarm: wake?.exactAlarm ?? false,
    fullScreenIntent: wake?.fullScreenIntent ?? false,
    camera: wake?.camera ?? false,
    usageAccess: guard?.usageAccess ?? false,
    overlay: guard?.overlay ?? false,
    battery: guard?.ignoringBatteryOptimizations ?? false,
    doNotDisturb: doNotDisturb ?? false,
  };
  const all = Object.values(granted);
  return { granted, count: all.filter(Boolean).length, total: all.length };
}

/** Satu plugin yang gagal tidak boleh mengosongkan seluruh halaman; izinnya dianggap belum ada. */
function orNull<T>(status: Promise<T>): Promise<T | null> {
  return status.catch((error: unknown) => {
    console.warn('Izin HP gagal dibaca', error);
    return null;
  });
}

export function openPermission(platform: Platform, type: PhonePermission): Promise<unknown> {
  switch (type) {
    case 'doNotDisturb':
      return platform.soundMode.openAccessSettings();
    case 'exactAlarm':
    case 'fullScreenIntent':
    case 'camera':
      return platform.wakeAlarm.openPermissionSettings(type);
    default:
      return platform.guard.openPermissionSettings(type);
  }
}

/** Semua izin Android yang dipakai Lazybreaker. `null` = bukan Android, atau belum terbaca. */
export function usePhonePermissions(): {
  supported: boolean;
  permissions: PhonePermissions | null;
  refresh: () => void;
} {
  const { guard, wakeAlarm, soundMode } = usePlatform();
  const supported = wakeAlarm.isSupported();
  const [permissions, setPermissions] = useState<PhonePermissions | null>(null);
  const refresh = useCallback(() => {
    if (!supported) return;
    void Promise.all([
      orNull(guard.getPermissionStatus()),
      orNull(wakeAlarm.getPermissionStatus()),
      orNull(soundMode.hasAccess()),
    ]).then(([g, w, sound]) => setPermissions(summarize(g, w, sound)));
  }, [supported, guard, wakeAlarm, soundMode]);

  useEffect(() => {
    refresh();
    // Izinnya diberikan di layar Android, jadi dibaca ulang saat pengguna kembali.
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

  return { supported, permissions, refresh };
}
