import type { PlatformAdapters } from '../../create-platform';
import { createWebBookFiles } from './book-files';
import { createWebFileExport } from './file-export';
import { createWebIdle } from './idle';
import { createWebNotifications } from './notifications';
import { createWebPrint } from './print';
import { createWebSecureStorage } from './secure-storage';
import {
  createUnsupportedBlockScreen,
  createUnsupportedGuard,
  createUnsupportedSoundMode,
  createUnsupportedWakeAlarm,
} from './unsupported';

export function createWebAdapters(): PlatformAdapters {
  return {
    notifications: createWebNotifications(),
    guard: createUnsupportedGuard(),
    wakeAlarm: createUnsupportedWakeAlarm(),
    soundMode: createUnsupportedSoundMode(),
    idle: createWebIdle(),
    secureStorage: createWebSecureStorage(),
    bookFiles: createWebBookFiles(),
    fileExport: createWebFileExport(),
    print: createWebPrint(),
    blockScreen: createUnsupportedBlockScreen(),
  };
}
