import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { PlatformUnsupportedError } from '../../errors';
import type {
  GuardDeviceInfo,
  GuardEventRecord,
  GuardNativeConfigPayload,
  GuardPermissions,
  GuardPermissionType,
  GuardPort,
  GuardPullResult,
  GuardStatus,
  InstalledApp,
} from '../../ports';
import type { Unsubscribe } from '../../types';

/** Bentuk mentah GuardPlugin.kt (apps/app/android/.../guard/GuardPlugin.kt). */
export interface GuardPluginApi {
  getPermissionStatus(): Promise<GuardPermissions>;
  openPermissionSettings(options: { type: GuardPermissionType }): Promise<void>;
  getDeviceInfo(): Promise<GuardDeviceInfo>;
  listInstalledApps(): Promise<{ apps: InstalledApp[] }>;
  getProtectedApps(): Promise<{ apps: string[] }>;
  applyConfig(options: { config: GuardNativeConfigPayload }): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  getStatus(): Promise<GuardStatus>;
  pullUsage(options: { since: string | null }): Promise<GuardPullResult>;
  testBlock(): Promise<void>;
  addListener(
    event: 'guardEvent',
    cb: (event: GuardEventRecord) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    event: 'guardNavigate',
    cb: (data: { route: string }) => void,
  ): Promise<PluginListenerHandle>;
}

/** Listener Capacitor dipasang async; ubah jadi fungsi berhenti yang sinkron. */
function subscribe(handle: Promise<PluginListenerHandle>): Unsubscribe {
  let removed = false;
  let active: PluginListenerHandle | undefined;
  // Plugin native bisa tidak ada (APK lama, web): listener tidak terpasang, tanpa unhandled rejection.
  handle.then(
    (h) => {
      if (removed) void h.remove();
      else active = h;
    },
    () => undefined,
  );
  return () => {
    removed = true;
    void active?.remove();
  };
}

export function createAndroidGuard(
  plugin: GuardPluginApi = registerPlugin<GuardPluginApi>('Guard'),
): GuardPort {
  return {
    isSupported: () => true,
    getPermissionStatus: () => plugin.getPermissionStatus(),
    openPermissionSettings: (type) => plugin.openPermissionSettings({ type }),
    getDeviceInfo: () => plugin.getDeviceInfo(),
    listInstalledApps: async () => (await plugin.listInstalledApps()).apps,
    getProtectedApps: async () => (await plugin.getProtectedApps()).apps,
    // Android memakai daftar launcher; tidak ada file aplikasi untuk dipilih.
    pickApp: () => Promise.reject(new PlatformUnsupportedError('Pilih file aplikasi', 'android')),
    applyConfig: (config) => plugin.applyConfig({ config }),
    start: () => plugin.start(),
    stop: () => plugin.stop(),
    getStatus: () => plugin.getStatus(),
    pullUsage: (since) => plugin.pullUsage({ since }),
    testBlock: () => plugin.testBlock(),
    onEvent: (cb) => subscribe(plugin.addListener('guardEvent', cb)),
    onNavigate: (cb) => subscribe(plugin.addListener('guardNavigate', ({ route }) => cb(route))),
  };
}
