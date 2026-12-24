import type { WakePermissions } from '@lazy-breaker/platform';
import { useEffect, useState } from 'react';
import { useMeetingAlarms } from '@/app/data/meeting-alarms';
import { usePlatform } from '@/app/use-platform';
import { needsCamera } from '../lib/alarm-draft';
import { useWakeAlarms } from '../lib/hooks';
import { PermissionBanner } from './WakePanels';

/** Peringatan izin alarm di atas halaman Alarm & Kunci; hanya di HP dan hanya bila ada alarm menyala, termasuk alarm rapat. */
export function WakePermissionNotice() {
  const { wakeAlarm } = usePlatform();
  const alarms = useWakeAlarms();
  const meetings = Object.keys(useMeetingAlarms() ?? {}).length;
  const [permissions, setPermissions] = useState<WakePermissions | null>(null);

  useEffect(() => {
    if (!wakeAlarm.isSupported()) return;
    let alive = true;
    const refresh = () => {
      void wakeAlarm
        .getPermissionStatus()
        .then((p) => alive && setPermissions(p))
        .catch(() => undefined);
    };
    refresh();
    // Kembali dari layar pengaturan sistem → baca ulang izin.
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [wakeAlarm]);

  const active = alarms?.filter((a) => a.is_enabled) ?? [];
  if (!permissions || active.length + meetings === 0) return null;
  return (
    <PermissionBanner
      permissions={permissions}
      cameraNeeded={active.some((a) => needsCamera(a.challenges))}
    />
  );
}
