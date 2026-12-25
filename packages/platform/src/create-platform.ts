import { createAndroidAdapters } from './adapters/android';
import { createDesktopAdapters } from './adapters/desktop';
import { createWebAdapters } from './adapters/web';
import { capabilitiesFor } from './capabilities';
import { detectPlatform } from './detect';
import type {
  BlockScreenPort,
  BookFilesPort,
  FileExportPort,
  GuardPort,
  IdlePort,
  NotificationsPort,
  PrintPort,
  SecureStoragePort,
  SoundModePort,
  WakeAlarmPort,
} from './ports';
import type { Capabilities, PlatformKind } from './types';

export interface PlatformAdapters {
  notifications: NotificationsPort;
  guard: GuardPort;
  wakeAlarm: WakeAlarmPort;
  soundMode: SoundModePort;
  idle: IdlePort;
  secureStorage: SecureStoragePort;
  bookFiles: BookFilesPort;
  fileExport: FileExportPort;
  print: PrintPort;
  blockScreen: BlockScreenPort;
}

export interface Platform extends PlatformAdapters {
  kind: PlatformKind;
  capabilities: Capabilities;
}

const adapterFactories: Record<PlatformKind, () => PlatformAdapters> = {
  web: createWebAdapters,
  android: createAndroidAdapters,
  desktop: createDesktopAdapters,
};

export function createPlatform(kind: PlatformKind = detectPlatform()): Platform {
  return { kind, capabilities: capabilitiesFor(kind), ...adapterFactories[kind]() };
}
