import { PlatformUnsupportedError } from '../../errors';
import type { BlockScreenPort, GuardPort, SoundModePort, WakeAlarmPort } from '../../ports';

function reject(feature: string): Promise<never> {
  return Promise.reject(new PlatformUnsupportedError(feature, 'web'));
}

export function createUnsupportedGuard(): GuardPort {
  return {
    isSupported: () => false,
    getPermissionStatus: () => reject('Lazy Guard'),
    openPermissionSettings: () => reject('Lazy Guard'),
    getDeviceInfo: () => reject('Lazy Guard'),
    listInstalledApps: () => reject('Lazy Guard'),
    getProtectedApps: () => reject('Lazy Guard'),
    pickApp: () => reject('Lazy Guard'),
    applyConfig: () => reject('Lazy Guard'),
    start: () => reject('Lazy Guard'),
    stop: () => reject('Lazy Guard'),
    getStatus: () => reject('Lazy Guard'),
    pullUsage: () => reject('Lazy Guard'),
    testBlock: () => reject('Lazy Guard'),
    onEvent: () => () => undefined,
    onNavigate: () => () => undefined,
  };
}

export function createUnsupportedWakeAlarm(): WakeAlarmPort {
  return {
    isSupported: () => false,
    getPermissionStatus: () => reject('Wake Up'),
    openPermissionSettings: () => reject('Wake Up'),
    applyConfig: () => reject('Wake Up'),
    getStatus: () => reject('Wake Up'),
    testRing: () => reject('Wake Up'),
    pullLogs: () => reject('Wake Up'),
    onDismissed: () => () => undefined,
  };
}

export function createUnsupportedSoundMode(): SoundModePort {
  return {
    isSupported: () => false,
    hasAccess: () => reject('Senyap otomatis'),
    openAccessSettings: () => reject('Senyap otomatis'),
    applyConfig: () => reject('Senyap otomatis'),
  };
}

export function createUnsupportedBlockScreen(): BlockScreenPort {
  return {
    isSupported: () => false,
    current: () => Promise.resolve(null),
    onChange: () => () => undefined,
    close: () => reject('Layar blokir'),
    emergencyUnlock: () => reject('Layar blokir'),
    openRoute: () => reject('Layar blokir'),
  };
}
