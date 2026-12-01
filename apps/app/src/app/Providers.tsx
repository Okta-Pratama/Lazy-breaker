import type { Platform } from '@lazy-breaker/platform';
import { TooltipProvider } from '@lazy-breaker/ui';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { PlatformProvider } from './PlatformProvider';
import { queryClient as defaultQueryClient } from './query-client';
import { useTheme } from './theme/use-theme';

function ThemeSync() {
  useTheme();
  return null;
}

export function Providers({
  children,
  platform,
  queryClient = defaultQueryClient,
}: {
  children: ReactNode;
  platform?: Platform;
  queryClient?: QueryClient;
}) {
  return (
    <PlatformProvider platform={platform}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ThemeSync />
          {children}
        </TooltipProvider>
      </QueryClientProvider>
    </PlatformProvider>
  );
}
