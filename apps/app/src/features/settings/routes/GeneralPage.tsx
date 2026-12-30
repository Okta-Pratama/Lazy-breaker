import { Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/app/stores/ui-store';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { LinkRow } from '@/shared/LinkRows';
import { SettingsPage } from '@/shared/SettingsPage';
import { ZoneRow } from '../components/ZoneRow';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../lib/appearance';
import { usePhonePermissions } from '../lib/use-phone-permissions';

/** Pengaturan › Umum: tampilan, zona waktu, dan izin HP. */
export function Component() {
  const { t } = useTranslation();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const { supported, permissions } = usePhonePermissions();
  return (
    <SettingsPage section="general">
      <Section id="settings-look" title={t('settings.appearance')}>
        <ul className="divide-y border-t">
          <li className="py-4 lg:py-3">
            <ChoiceGroup
              variant="row"
              name="theme"
              legend={t('settings.theme')}
              options={THEME_OPTIONS}
              value={theme}
              onChange={setTheme}
            />
          </li>
          <li className="py-4 lg:py-3">
            <ChoiceGroup
              variant="row"
              name="language"
              legend={t('settings.language')}
              options={LANGUAGE_OPTIONS}
              value={language}
              onChange={setLanguage}
            />
          </li>
        </ul>
      </Section>
      <Section id="settings-device" title={t('settings.device')}>
        <ul className="divide-y border-t">
          <ZoneRow />
          {supported ? (
            <LinkRow
              to="/settings/permissions"
              back={{ back: '/settings/general' }}
              title={t('settings.permissions.title')}
              note={
                permissions
                  ? t('settings.permissions.count', {
                      granted: permissions.count,
                      total: permissions.total,
                    })
                  : undefined
              }
            />
          ) : null}
        </ul>
      </Section>
    </SettingsPage>
  );
}
