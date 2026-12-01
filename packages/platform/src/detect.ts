import { Capacitor } from '@capacitor/core';
import { isTauri } from '@tauri-apps/api/core';
import type { PlatformKind } from './types';

export interface PlatformEnv {
  isCapacitorNative(): boolean;
  isTauri(): boolean;
}

const defaultEnv: PlatformEnv = {
  isCapacitorNative: () => Capacitor.isNativePlatform(),
  isTauri: () => isTauri(),
};

export function detectPlatform(env: PlatformEnv = defaultEnv): PlatformKind {
  if (env.isCapacitorNative()) return 'android';
  if (env.isTauri()) return 'desktop';
  return 'web';
}
