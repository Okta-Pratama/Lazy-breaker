import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';

// TODO Fase 3/7: perintah Tauri (scheduler.rs, guard.rs, idle.rs) dan tauri-plugin-store.
export function createDesktopAdapters(): PlatformAdapters {
  return createWebAdapters();
}
