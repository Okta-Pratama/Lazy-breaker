import { usePlatform } from '@/app/use-platform';
import { useWakeSync } from '../lib/use-wake-sync';

/** Dipasang sekali setelah masuk; hanya aktif di platform yang punya Wake Up (Android). */
export function WakeSync() {
  const platform = usePlatform();
  return platform.wakeAlarm.isSupported() ? <WakeSyncActive /> : null;
}

function WakeSyncActive() {
  useWakeSync();
  return null;
}
