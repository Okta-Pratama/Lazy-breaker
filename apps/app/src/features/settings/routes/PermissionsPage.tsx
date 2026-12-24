import { Button, Skeleton } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { Page, UnsupportedOnPlatform } from '@/shared/Page';
import {
  openPermission,
  PERMISSION_GROUPS,
  usePhonePermissions,
} from '../lib/use-phone-permissions';

/** Pengaturan › Izin di HP ini: semua izin Android, gunanya, dan statusnya (CLAUDE.md §9). */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const { supported, permissions, refresh } = usePhonePermissions();
  const title = t('settings.permissions.title');

  if (!supported) {
    return (
      <Page title={title} backTo="/settings">
        <UnsupportedOnPlatform feature={title} capability="wakeUp" />
      </Page>
    );
  }
  return (
    <Page title={title} description={t('settings.permissions.description')} backTo="/settings">
      {permissions ? (
        <div className="flex max-w-2xl flex-col gap-8">
          {PERMISSION_GROUPS.map(({ key, items }) => (
            <section key={key} aria-labelledby={`permission-${key}`}>
              <h2 id={`permission-${key}`} className="mb-2 text-sm text-muted-foreground">
                {t(`settings.permissions.groups.${key}`)}
              </h2>
              <ul className="divide-y rounded-lg border bg-card">
                {items.map((type) => {
                  const name = t(`settings.permissions.items.${type}.title`);
                  return (
                    <li key={type} className="flex flex-col items-start gap-3 px-5 py-4">
                      <div className="flex w-full items-center justify-between gap-4">
                        <h3 className="text-sm font-medium">{name}</h3>
                        {permissions.granted[type] ? (
                          <p className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                            <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
                            {t('settings.permissions.granted')}
                          </p>
                        ) : null}
                      </div>
                      <p className="-mt-2 text-sm text-muted-foreground">
                        {t(`settings.permissions.items.${type}.why`)}
                      </p>
                      {permissions.granted[type] ? null : (
                        <Button
                          variant="outline"
                          aria-label={t('settings.permissions.allowNamed', { name })}
                          onClick={() => {
                            void openPermission(platform, type).then(refresh, () => undefined);
                          }}
                        >
                          {t('settings.permissions.allow')}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <Skeleton className="h-64 w-full max-w-2xl" />
      )}
    </Page>
  );
}
