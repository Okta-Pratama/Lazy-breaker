export type { Capabilities, PlatformKind, Unsubscribe } from './types';
export type * from './ports';
export { capabilitiesFor, platformsWith } from './capabilities';
export { detectPlatform, type PlatformEnv } from './detect';
export { createPlatform, type Platform, type PlatformAdapters } from './create-platform';
export { PlatformUnsupportedError } from './errors';
