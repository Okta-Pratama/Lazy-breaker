import { Section } from '@lazy-breaker/ui';
import {
  AlarmClock,
  Bell,
  ChartColumn,
  CircleHelp,
  CircleUserRound,
  CloudCheck,
  KeyRound,
  Mail,
  Smartphone,
  Target,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { useUiStore } from '@/app/stores/ui-store';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { ActionRow, LinkRow, LinkRows } from '@/shared/LinkRows';
import { Page } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { EmailSheet } from '../components/EmailSheet';
import { PasswordSheet } from '../components/PasswordSheet';
import { SignOutRow } from '../components/SignOutRow';
import { ZoneRow } from '../components/ZoneRow';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../lib/appearance';
import { usePhonePermissions } from '../lib/use-phone-permissions';
import { useSaveState } from '../lib/use-save-state';

const BACK: BackState = { back: '/settings' };

/** Pengaturan: akun, tiap fitur, tampilan, lalu aplikasinya. Yang sekali pilih langsung di sini. */
export function Component() {
  const { t } = useTranslation();
  const { session } = useData();
  const profile = useProfile();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const saved = useSaveState();
  const { supported, permissions } = usePhonePermissions();
  const [sheet, setSheet] = useState<'email' | 'password' | null>(null);
  const close = () => setSheet(null);

  const feature = (key: string) => ({
    title: t(`nav.${key}`),
    note: t(`settings.features.${key}`),
  });
  // Yang ditolak server didahulukan karena perlu ditangani sendiri.
  const dataNote =
    saved.rejected > 0
      ? t('settings.sync.rejected', { count: saved.rejected })
      : t(`settings.sync.${saved.state}`, { when: saved.when });

  return (
    <Page title={t('settings.title')}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-10">
          <Section id="settings-account" title={t('settings.account.title')}>
            <ul className="divide-y border-t">
              <LinkRow
                to="/profile"
                back={BACK}
                icon={CircleUserRound}
                title={profile?.display_name || t('profile.title')}
                note={t('profile.settingsNote')}
              />
              <ActionRow
                icon={Mail}
                title={t('auth.fields.email')}
                note={session?.email}
                onClick={() => setSheet('email')}
              />
              <ActionRow
                icon={KeyRound}
                title={t('auth.fields.password')}
                onClick={() => setSheet('password')}
              />
              <LinkRow
                to="/settings/sync"
                back={BACK}
                icon={CloudCheck}
                title={t('sync.title')}
                note={dataNote}
              />
              <SignOutRow />
            </ul>
          </Section>
          <LinkRows
            id="settings-features"
            title={t('settings.featuresTitle')}
            back="/settings"
            items={[
              { to: '/settings/productivity', icon: Target, ...feature('focus') },
              { to: '/settings/finance', icon: Wallet, ...feature('finance') },
              { to: '/settings/guard', icon: AlarmClock, ...feature('guard') },
              { to: '/settings/coach', icon: ChartColumn, ...feature('stats') },
            ]}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          <Section id="settings-look" title={t('settings.appearance')}>
            <div className="flex flex-col gap-6 border-t pt-4">
              <ChoiceGroup
                name="theme"
                legend={t('settings.theme')}
                options={THEME_OPTIONS}
                value={theme}
                onChange={setTheme}
              />
              <ChoiceGroup
                name="language"
                legend={t('settings.language')}
                options={LANGUAGE_OPTIONS}
                value={language}
                onChange={setLanguage}
              />
            </div>
          </Section>
          <Section id="settings-app" title={t('settings.appTitle')}>
            <ul className="divide-y border-t">
              <LinkRow
                to="/settings/reminders"
                back={BACK}
                icon={Bell}
                title={t('settings.reminders.title')}
                note={t('settings.reminders.note')}
              />
              <ZoneRow />
              {supported ? (
                <LinkRow
                  to="/settings/permissions"
                  back={BACK}
                  icon={Smartphone}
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
              <LinkRow
                to="/settings/help"
                back={BACK}
                icon={CircleHelp}
                title={t('help.title')}
                note={t('help.note')}
              />
            </ul>
          </Section>
        </div>
      </div>
      <EmailSheet open={sheet === 'email'} onClose={close} />
      <PasswordSheet open={sheet === 'password'} onClose={close} />
    </Page>
  );
}
