import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';
import { createAndroidFileExport } from './file-export';
import { createAndroidGuard } from './guard';
import { createAndroidNotifications } from './notifications';
import { createAndroidPrint } from './print';
import { createAndroidSoundMode } from './sound-mode';
import { createAndroidWakeAlarm } from './wake-alarm';

// TODO: @capacitor/preferences untuk penyimpanan sesi.
export function createAndroidAdapters(): PlatformAdapters {
  return {
    ...createWebAdapters(),
    notifications: createAndroidNotifications(),
    fileExport: createAndroidFileExport(),
    guard: createAndroidGuard(),
    wakeAlarm: createAndroidWakeAlarm(),
    soundMode: createAndroidSoundMode(),
    print: createAndroidPrint(),
  };
}
