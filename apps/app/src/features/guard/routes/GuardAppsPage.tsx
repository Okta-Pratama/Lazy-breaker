import type { RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, EmptyState, Section, Skeleton } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { deviceLabel } from '@/app/data/device';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { PadlockPicture } from '@/shared/pictures/PadlockPicture';
import { AppLimitSheet } from '../components/AppLimitSheet';
import { AppRow } from '../components/AppRow';
import { useDeviceId, useGuardRows } from '../lib/use-guard-data';

const BACK: BackState = { back: '/guard/apps' };

/** Aplikasi yang dibatasi, per perangkat, dan batas harian tiap aplikasi (04 §2.6, §6). */
export function Component() {
  const { t, i18n } = useTranslation();
  const native = usePlatform().guard.isSupported();
  const navigate = useNavigate();
  const { db } = useData();
  const rows = useGuardRows();
  const deviceId = useDeviceId();
  const devices = useLiveRows(() => db.rows('devices').toArray(), [db]);
  const [editing, setEditing] = useState<string | null>(null);

  if (!rows || !devices || !deviceId) {
    return (
      <Page picture={<PadlockPicture />} title={t('guard.appsTitle')} backTo="/guard">
        <Skeleton className="h-64 w-full" />
      </Page>
    );
  }
  if (rows.apps.length === 0) {
    return (
      <Page picture={<PadlockPicture />} title={t('guard.appsTitle')} backTo="/guard">
        <EmptyState
          title={t('guard.apps.emptyTitle')}
          description={t(native ? 'guard.apps.emptyNative' : 'guard.apps.emptyOther')}
          {...(native
            ? {
                action: {
                  label: t('guard.apps.pick'),
                  onClick: () => void navigate('/guard/setup'),
                },
              }
            : {})}
        />
      </Page>
    );
  }

  const names = new Map(devices.map((d) => [d.id, deviceLabel(d.name, t)]));
  const byDevice = new Map<string, RowOf<'guard_apps'>[]>();
  for (const app of rows.apps) {
    byDevice.set(app.device_id, [...(byDevice.get(app.device_id) ?? []), app]);
  }
  const compare = new Intl.Collator(i18n.language).compare;
  const groups = [...byDevice]
    .map(([id, apps]) => {
      const device = names.get(id) ?? t('guard.apps.unknownDevice');
      return {
        id,
        here: id === deviceId,
        title: id === deviceId ? t('guard.apps.thisDevice', { device }) : device,
        // Yang dilepas tetap di tempatnya, supaya baris yang baru diketuk tidak meloncat.
        apps: apps.sort((a, b) => compare(a.display_name, b.display_name)),
      };
    })
    .sort((a, b) => Number(b.here) - Number(a.here) || compare(a.title, b.title));

  return (
    <Page
      picture={<PadlockPicture />}
      title={t('guard.appsTitle')}
      description={t('guard.apps.description')}
      backTo="/guard"
      actions={
        native ? (
          <Button asChild variant="outline">
            <Link to="/guard/setup?step=apps" state={BACK}>
              {t('guard.apps.add')}
            </Link>
          </Button>
        ) : null
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
        {groups.map(({ id, title, apps }) => (
          <Section key={id} id={`device-${id}`} title={title}>
            <ul className="divide-y border-t">
              {apps.map((app) => (
                <AppRow key={app.id} app={app} onEdit={() => setEditing(app.id)} />
              ))}
            </ul>
          </Section>
        ))}
      </div>
      <AppLimitSheet
        app={rows.apps.find((a) => a.id === editing)}
        onClose={() => setEditing(null)}
      />
    </Page>
  );
}
