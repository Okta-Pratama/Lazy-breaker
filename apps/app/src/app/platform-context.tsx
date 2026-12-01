import { createPlatform, type Platform } from '@lazy-breaker/platform';
import { createContext, useContext, useState, type ReactNode } from 'react';

const PlatformContext = createContext<Platform | null>(null);

export function PlatformProvider({
  platform,
  children,
}: {
  /** Disuntikkan di tes; default mendeteksi platform saat runtime. */
  platform?: Platform;
  children: ReactNode;
}) {
  const [value] = useState(() => platform ?? createPlatform());
  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): Platform {
  const platform = useContext(PlatformContext);
  if (!platform) throw new Error('usePlatform harus dipakai di dalam <PlatformProvider>');
  return platform;
}
