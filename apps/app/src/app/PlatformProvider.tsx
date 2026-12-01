import { createPlatform, type Platform } from '@lazy-breaker/platform';
import { useState, type ReactNode } from 'react';
import { PlatformContext } from './use-platform';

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
