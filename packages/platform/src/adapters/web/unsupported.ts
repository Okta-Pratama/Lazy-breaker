import { PlatformUnsupportedError } from '../../errors';
import type { GuardPort, WakeAlarmPort } from '../../ports';

function reject(feature: string): Promise<never> {
  return Promise.reject(new PlatformUnsupportedError(feature, 'web'));
}

export function createUnsupportedGuard(): GuardPort {
  return {
    isSupported: () => false,
    getPermissionStatus: () => reject('Lazy Guard'),
    openPermissionSettings: () => reject('Lazy Guard'),
    listInstalledApps: () => reject('Lazy Guard'),
    applyConfig: () => reject('Lazy Guard'),
    start: () => reject('Lazy Guard'),
    stop: () => reject('Lazy Guard'),
    pullUsage: () => reject('Lazy Guard'),
    onEvent: () => () => undefined,
  };
}

export function createUnsupportedWakeAlarm(): WakeAlarmPort {
  return {
    isSupported: () => false,
    getPermissionStatus: () => reject('Wake Up'),
    openPermissionSettings: () => reject('Wake Up'),
    replaceSchedule: () => reject('Wake Up'),
    testRing: () => reject('Wake Up'),
    pullLogs: () => reject('Wake Up'),
  };
}
