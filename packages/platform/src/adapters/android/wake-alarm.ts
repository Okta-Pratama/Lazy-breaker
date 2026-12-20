import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type {
  WakeAlarmPort,
  WakeNativeConfigPayload,
  WakePermissions,
  WakePermissionType,
  WakePullResult,
  WakeStatus,
  WakeTestOptions,
} from '../../ports';
import { subscribe } from './listener';

/** Bentuk mentah WakeAlarmPlugin.kt (apps/app/android/.../wakeup/WakeAlarmPlugin.kt). */
export interface WakeAlarmPluginApi {
  getPermissionStatus(): Promise<WakePermissions>;
  openPermissionSettings(options: { type: WakePermissionType }): Promise<void>;
  applyConfig(options: { config: WakeNativeConfigPayload }): Promise<void>;
  getStatus(): Promise<WakeStatus>;
  testRing(options: WakeTestOptions): Promise<void>;
  pullLogs(options: { since: string | null }): Promise<WakePullResult>;
  addListener(
    event: 'wakeDismissed',
    cb: (data: { logId: string }) => void,
  ): Promise<PluginListenerHandle>;
}

export function createAndroidWakeAlarm(
  plugin: WakeAlarmPluginApi = registerPlugin<WakeAlarmPluginApi>('WakeAlarm'),
): WakeAlarmPort {
  return {
    isSupported: () => true,
    getPermissionStatus: () => plugin.getPermissionStatus(),
    openPermissionSettings: (type) => plugin.openPermissionSettings({ type }),
    applyConfig: (config) => plugin.applyConfig({ config }),
    getStatus: () => plugin.getStatus(),
    testRing: (options) => plugin.testRing(options),
    pullLogs: (since) => plugin.pullLogs({ since }),
    onDismissed: (cb) => subscribe(plugin.addListener('wakeDismissed', cb)),
  };
}
