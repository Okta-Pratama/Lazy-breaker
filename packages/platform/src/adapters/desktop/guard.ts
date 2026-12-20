import type {
  GuardDeviceInfo,
  GuardEventRecord,
  GuardPermissions,
  GuardPort,
  GuardPullResult,
  GuardStatus,
  InstalledApp,
} from '../../ports';
import {
  isWindowsHost,
  subscribe,
  tauriInvoke,
  tauriListen,
  type Invoke,
  type Listen,
} from './tauri';

/**
 * Windows: perintah Tauri di `src-tauri/src/guard/commands.rs`, kontrak sama dengan
 * `GuardPlugin.kt`. Windows tidak punya izin per aplikasi, jadi semua izin dilaporkan lengkap.
 */
export function createDesktopGuard(
  call: Invoke = tauriInvoke,
  listen: Listen = tauriListen,
  supported: boolean = isWindowsHost(),
): GuardPort {
  return {
    isSupported: () => supported,
    getPermissionStatus: () => call('guard_get_permission_status') as Promise<GuardPermissions>,
    // Tidak ada layar izin di Windows.
    openPermissionSettings: () => Promise.resolve(),
    getDeviceInfo: () => call('guard_get_device_info') as Promise<GuardDeviceInfo>,
    listInstalledApps: () => call('guard_list_installed_apps') as Promise<InstalledApp[]>,
    getProtectedApps: () => call('guard_get_protected_apps') as Promise<string[]>,
    pickApp: () => call('guard_pick_app') as Promise<InstalledApp | null>,
    applyConfig: async (config) => {
      await call('guard_apply_config', { config });
    },
    start: async () => {
      await call('guard_start');
    },
    stop: async () => {
      await call('guard_stop');
    },
    getStatus: () => call('guard_get_status') as Promise<GuardStatus>,
    pullUsage: (since) => call('guard_pull_usage', { since }) as Promise<GuardPullResult>,
    testBlock: async () => {
      await call('guard_test_block');
    },
    onEvent: (cb) => subscribe(listen('guard://event', (p) => cb(p as GuardEventRecord))),
    onNavigate: (cb) => subscribe(listen('guard://navigate', (p) => cb(String(p)))),
  };
}
