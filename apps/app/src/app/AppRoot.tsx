import { EmptyState } from '@lazy-breaker/ui';
import { ServerCog } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RouterProvider } from 'react-router';
import { DataProvider } from './data/DataProvider';
import type { Services } from './data/services';
import { createAppRouter } from './router';

/** Akar aplikasi. `services === null` berarti `.env.local` belum diisi. */
export function AppRoot({ services }: { services: Services | null }) {
  const [router] = useState(() => (services ? createAppRouter() : null));
  if (!services || !router) return <ServerNotConfigured />;
  return (
    <DataProvider services={services}>
      <RouterProvider router={router} />
    </DataProvider>
  );
}

function ServerNotConfigured() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <EmptyState
        icon={ServerCog}
        title={t('serverConfig.title')}
        description={t('serverConfig.description')}
      >
        <ol className="list-decimal space-y-1 pl-5 text-left text-sm text-muted-foreground">
          <li>{t('serverConfig.step1')}</li>
          <li>{t('serverConfig.step2')}</li>
          <li>{t('serverConfig.step3')}</li>
        </ol>
      </EmptyState>
    </main>
  );
}
