import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';
import { createDesktopBlockScreen } from './block-screen';
import { createDesktopFileExport } from './file-export';
import { createDesktopGuard } from './guard';
import { createDesktopIdle } from './idle';
import { createDesktopNotifications } from './notifications';

// TODO: tauri-plugin-store untuk secureStorage (sesi masih di localStorage WebView).
export function createDesktopAdapters(): PlatformAdapters {
  const web = createWebAdapters();
  return {
    ...web,
    notifications: createDesktopNotifications(),
    fileExport: createDesktopFileExport(),
    guard: createDesktopGuard(),
    idle: createDesktopIdle(web.idle),
    blockScreen: createDesktopBlockScreen(),
  };
}
