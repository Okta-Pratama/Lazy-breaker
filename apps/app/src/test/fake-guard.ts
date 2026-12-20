import {
  capabilitiesFor,
  createPlatform,
  type GuardDeviceInfo,
  type GuardEventRecord,
  type GuardNativeConfigPayload,
  type GuardPermissions,
  type GuardPermissionType,
  type GuardPort,
  type GuardPullResult,
  type GuardStatus,
  type InstalledApp,
  type Platform,
} from '@lazy-breaker/platform';
import { FakeIdle } from './fake-idle';

/** GuardPort palsu untuk tes UI/sinkron Guard; semua keadaan bisa diatur & diperiksa. */
export class FakeGuard implements GuardPort {
  permissions: GuardPermissions = {
    usageAccess: false,
    overlay: false,
    notifications: true,
    ignoringBatteryOptimizations: false,
  };
  device: GuardDeviceInfo = {
    manufacturer: 'xiaomi',
    brand: 'redmi',
    model: 'Note',
    sdkInt: 37,
    store: 'play',
  };
  apps: InstalledApp[] = [
    { id: 'com.mobile.legends', label: 'Mobile Legends', category: 'game' },
    { id: 'com.instagram.android', label: 'Instagram', category: 'social' },
    { id: 'com.google.android.youtube', label: 'YouTube', category: 'video' },
    { id: 'id.co.bankbsi', label: 'BSI Mobile', category: 'other' },
  ];
  protectedApps = ['com.google.android.dialer', 'com.oktapratama.lazybreaker'];
  status: GuardStatus = {
    enabled: false,
    running: false,
    canBlock: false,
    configGeneratedAt: null,
  };
  pull: GuardPullResult = { usage: [], events: [], interruption: null, cursor: 'c1' };
  readonly applied: GuardNativeConfigPayload[] = [];
  readonly opened: GuardPermissionType[] = [];
  testBlocks = 0;
  /** Hasil dialog pilih `.exe` berikutnya (`null` = dibatalkan, Error = ditolak). */
  picked: InstalledApp | null | Error = null;
  private eventListeners = new Set<(e: GuardEventRecord) => void>();
  private navigateListeners = new Set<(route: string) => void>();

  isSupported = () => true;
  getPermissionStatus = () => Promise.resolve({ ...this.permissions });
  openPermissionSettings = (type: GuardPermissionType) => {
    this.opened.push(type);
    return Promise.resolve();
  };
  getDeviceInfo = () => Promise.resolve(this.device);
  listInstalledApps = () => Promise.resolve(this.apps);
  getProtectedApps = () => Promise.resolve(this.protectedApps);
  pickApp = () =>
    this.picked instanceof Error ? Promise.reject(this.picked) : Promise.resolve(this.picked);
  applyConfig = (config: GuardNativeConfigPayload) => {
    this.applied.push(config);
    return Promise.resolve();
  };
  start = () => {
    if (!this.permissions.usageAccess || !this.permissions.overlay) {
      return Promise.reject(new Error('missing_permissions'));
    }
    this.status = { ...this.status, enabled: true, running: true, canBlock: true };
    return Promise.resolve();
  };
  stop = () => {
    this.status = { ...this.status, enabled: false, running: false };
    return Promise.resolve();
  };
  getStatus = () => Promise.resolve({ ...this.status });
  pullUsage = () => {
    const result = this.pull;
    this.pull = { usage: [], events: [], interruption: null, cursor: result.cursor };
    return Promise.resolve(result);
  };
  testBlock = () => {
    this.testBlocks += 1;
    return Promise.resolve();
  };
  onEvent = (cb: (e: GuardEventRecord) => void) => {
    this.eventListeners.add(cb);
    return () => this.eventListeners.delete(cb);
  };
  onNavigate = (cb: (route: string) => void) => {
    this.navigateListeners.add(cb);
    return () => this.navigateListeners.delete(cb);
  };

  emit(event: GuardEventRecord) {
    for (const cb of this.eventListeners) cb(event);
  }

  navigate(route: string) {
    for (const cb of this.navigateListeners) cb(route);
  }
}

/** Platform "desktop" (Windows) untuk tes: adapter web + FakeGuard. */
export function desktopPlatformWith(guard: FakeGuard): Platform {
  return {
    ...createPlatform('web'),
    idle: new FakeIdle(),
    kind: 'desktop',
    capabilities: capabilitiesFor('desktop'),
    guard,
  };
}

/** Platform "android" untuk tes: adapter web + FakeGuard. */
export function androidPlatformWith(guard: FakeGuard): Platform {
  return {
    ...createPlatform('web'),
    idle: new FakeIdle(),
    kind: 'android',
    capabilities: capabilitiesFor('android'),
    guard,
  };
}
