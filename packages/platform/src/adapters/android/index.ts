import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';
import { createAndroidFileExport } from './file-export';
import { createAndroidNotifications } from './notifications';

// TODO Fase 6/8: GuardPlugin, WakeAlarmPlugin, @capacitor/preferences.
export function createAndroidAdapters(): PlatformAdapters {
  return {
    ...createWebAdapters(),
    notifications: createAndroidNotifications(),
    fileExport: createAndroidFileExport(),
  };
}
