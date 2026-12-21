import type { RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { deviceLabel } from '@/app/data/device';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from '@lazy-breaker/ui';
import { AppWindow } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';
import { AppRow } from '../components/AppRow';
import { useDeviceId, useGuardRows } from '../lib/use-guard-data';

/** Aplikasi dibatasi per perangkat (04 §6) + batas harian per aplikasi. */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const { db } = useData();
  const rows = useGuardRows();
  const deviceId = useDeviceId();
  const devices = useLiveRows(() => db.rows('devices').toArray(), [db]);
  const native = platform.guard.isSupported();

  const actions = native ? (
    <Button asChild size="sm">
      <Link to="/guard/setup?step=apps">{t('guard.apps.edit')}</Link>
    </Button>
  ) : null;

  if (!rows || !devices) {
    return (
      <Page title={t('guard.appsTitle')} backTo="/guard" actions={actions}>
        <Skeleton className="h-64 w-full max-w-3xl" />
      </Page>
    );
  }

  const byDevice = new Map<string, RowOf<'guard_apps'>[]>();
  for (const app of rows.apps) {
    const list = byDevice.get(app.device_id) ?? [];
    list.push(app);
    byDevice.set(app.device_id, list);
  }
  const deviceName = new Map(devices.map((d) => [d.id, deviceLabel(d.name, t)]));
  // Perangkat ini dulu, lalu sisanya menurut nama.
  const groups = [...byDevice].sort(([a], [b]) =>
    a === deviceId
      ? -1
      : b === deviceId
        ? 1
        : (deviceName.get(a) ?? a).localeCompare(deviceName.get(b) ?? b),
  );

  return (
    <Page
      title={t('guard.appsTitle')}
      description={t('guard.apps.description')}
      backTo="/guard"
      actions={actions}
    >
      <div className="flex max-w-3xl flex-col gap-4">
        {groups.length === 0 ? (
          <EmptyState
            icon={AppWindow}
            title={t('guard.apps.emptyTitle')}
            description={t(native ? 'guard.apps.emptyNative' : 'guard.apps.emptyOther')}
          />
        ) : (
          groups.map(([id, apps]) => (
            <Card key={id}>
              <CardHeader>
                <CardTitle>
                  {deviceName.get(id) ?? t('guard.apps.unknownDevice')}
                  {id === deviceId ? (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      {t('guard.apps.thisDevice')}
                    </span>
                  ) : null}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col divide-y">
                  {apps
                    .sort(
                      (a, b) =>
                        Number(b.is_limited) - Number(a.is_limited) ||
                        a.display_name.localeCompare(b.display_name),
                    )
                    .map((app) => (
                      <AppRow key={`${app.id}-${app.updated_at}`} app={app} />
                    ))}
                </ul>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </Page>
  );
}
