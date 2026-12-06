import type { PlatformAdapters } from '../../create-platform';
import { createWebAdapters } from '../web';
import { createDesktopNotifications } from './notifications';

// TODO Fase 7: perintah Tauri (guard.rs, idle.rs) dan tauri-plugin-store.
export function createDesktopAdapters(): PlatformAdapters {
  return { ...createWebAdapters(), notifications: createDesktopNotifications() };
}
