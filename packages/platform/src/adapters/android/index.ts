import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';

// TODO Fase 3/6/8: local-notifications, GuardPlugin, WakeAlarmPlugin, @capacitor/preferences.
export function createAndroidAdapters(): PlatformAdapters {
  return createWebAdapters();
}
