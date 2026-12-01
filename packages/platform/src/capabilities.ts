import type { Capabilities, PlatformKind } from './types';

const table: Record<PlatformKind, Capabilities> = {
  web: {
    backgroundNotifications: false,
    appGuard: false,
    wakeUp: false,
    idleDetection: false,
    fileSystem: false,
  },
  android: {
    backgroundNotifications: true,
    appGuard: true,
    wakeUp: true,
    idleDetection: false,
    fileSystem: true,
  },
  desktop: {
    backgroundNotifications: true,
    appGuard: true,
    wakeUp: false,
    idleDetection: true,
    fileSystem: true,
  },
};

export function capabilitiesFor(kind: PlatformKind): Capabilities {
  return { ...table[kind] };
}

/** Platform yang mendukung sebuah kemampuan, urut web → android → desktop. */
export function platformsWith(capability: keyof Capabilities): PlatformKind[] {
  return (Object.keys(table) as PlatformKind[]).filter((kind) => table[kind][capability]);
}
