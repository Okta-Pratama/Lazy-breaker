import type { Platform } from '@lazy-breaker/platform';
import { createContext, useContext } from 'react';

export const PlatformContext = createContext<Platform | null>(null);

export function usePlatform(): Platform {
  const platform = useContext(PlatformContext);
  if (!platform) throw new Error('usePlatform harus dipakai di dalam <PlatformProvider>');
  return platform;
}
