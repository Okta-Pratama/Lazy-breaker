export type PlatformKind = 'web' | 'android' | 'desktop';

export type Unsubscribe = () => void;

export interface Capabilities {
  backgroundNotifications: boolean; // android, desktop
  appGuard: boolean; // android, desktop
  wakeUp: boolean; // android
  idleDetection: boolean; // desktop
  fileSystem: boolean; // android, desktop
}
