import { Button, ListRow, Section, Skeleton } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { UnsupportedOnPlatform } from '@/shared/Page';
import { SettingsPage } from '@/shared/SettingsPage';
import {
  openPermission,
  PHONE_PERMISSIONS,
  usePhonePermissions,
  type PhonePermission,
} from '../lib/use-phone-permissions';

/** Pengaturan › Izin di HP ini: yang belum diizinkan dulu, lalu yang sudah (CLAUDE.md §9). */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const { supported, permissions, refresh } = usePhonePermissions();
  const title = t('settings.permissions.title');

  if (!supported) {
    return (
      <SettingsPage section="general" title={title}>
        <UnsupportedOnPlatform feature={title} capability="wakeUp" />
      </SettingsPage>
    );
  }
  const missing = PHONE_PERMISSIONS.filter((type) => !permissions?.granted[type]);
  const given = PHONE_PERMISSIONS.filter((type) => permissions?.granted[type]);
  const nameOf = (type: PhonePermission) => t(`settings.permissions.items.${type}.title`);
  return (
    <SettingsPage
      section="general"
      title={title}
      description={t('settings.permissions.description')}
    >
      {permissions ? (
        <>
          {missing.length > 0 ? (
            <Section id="permission-missing" title={t('settings.permissions.missing')}>
              <ul className="divide-y border-t">
                {missing.map((type) => (
                  <ListRow
                    key={type}
                    align="center"
                    title={nameOf(type)}
                    note={t(`settings.permissions.items.${type}.why`)}
                    trailing={
                      <Button
                        variant="outline"
                        aria-label={t('settings.permissions.allowNamed', { name: nameOf(type) })}
                        onClick={() => {
                          void openPermission(platform, type).then(refresh, () => undefined);
                        }}
                      >
                        {t('settings.permissions.allow')}
                      </Button>
                    }
                  />
                ))}
              </ul>
            </Section>
          ) : null}
          {given.length > 0 ? (
            <Section id="permission-given" title={t('settings.permissions.given')}>
              <ul className="divide-y border-t">
                {given.map((type) => (
                  <ListRow
                    key={type}
                    title={nameOf(type)}
                    note={t(`settings.permissions.items.${type}.why`)}
                    control={
                      <Check
                        aria-hidden="true"
                        className="size-5 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                    }
                  />
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </SettingsPage>
  );
}
