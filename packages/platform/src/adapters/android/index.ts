import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';
import { createAndroidFileExport } from './file-export';
import { createAndroidGuard } from './guard';
import { createAndroidNotifications } from './notifications';

// TODO Fase 8: WakeAlarmPlugin, @capacitor/preferences.
export function createAndroidAdapters(): PlatformAdapters {
  return {
    ...createWebAdapters(),
    notifications: createAndroidNotifications(),
    fileExport: createAndroidFileExport(),
    guard: createAndroidGuard(),
  };
}
