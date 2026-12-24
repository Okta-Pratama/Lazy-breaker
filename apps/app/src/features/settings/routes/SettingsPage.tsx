import { useLiveRows } from '@lazy-breaker/db';
import {
  AlarmClock,
  Bell,
  ChartColumn,
  CircleHelp,
  CircleUserRound,
  KeyRound,
  Palette,
  RefreshCw,
  Smartphone,
  Target,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useProfile, useSyncStatus } from '@/app/data/hooks';
import { useUiStore } from '@/app/stores/ui-store';
import { useNow } from '@/features/schedule';
import { LinkRows, type LinkRowItem } from '@/shared/LinkRows';
import { Page } from '@/shared/Page';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../lib/appearance';
import { formatRelative } from '../lib/format-relative';
import { usePhonePermissions } from '../lib/use-phone-permissions';

/** Keadaan sinkron dalam satu baris; yang ditolak server didahulukan karena perlu ditangani. */
function useSyncNote(): string {
  const { t, i18n } = useTranslation();
  const { db } = useData();
  const { state, lastSyncedAt } = useSyncStatus();
  const rejected = useLiveRows(() => db.outbox_dead.count(), [db]) ?? 0;
  useNow(); // "2 menit yang lalu" ikut bertambah selama halaman terbuka.
  if (rejected > 0) return t('settings.sync.rejected', { count: rejected });
  if (state !== 'idle') return t(`sync.state.${state}`);
  if (!lastSyncedAt) return t('sync.state.never');
  return t('settings.sync.saved', { when: formatRelative(lastSyncedAt, i18n.language) });
}

/** Pengaturan: akun, tiap fitur, lalu aplikasinya. Isinya ada di halaman masing-masing. */
export function Component() {
  const { t } = useTranslation();
  const { session } = useData();
  const profile = useProfile();
  const theme = useUiStore((s) => s.theme);
  const language = useUiStore((s) => s.language);
  const syncNote = useSyncNote();
  const { supported, permissions } = usePhonePermissions();

  const feature = (key: string) => ({
    title: t(`nav.${key}`),
    note: t(`settings.features.${key}`),
  });
  const labelOf = (options: readonly { value: string; labelKey?: string }[], value: string) =>
    t(options.find((o) => o.value === value)?.labelKey ?? '');

  const permissionRow: LinkRowItem[] = supported
    ? [
        {
          to: '/settings/permissions',
          icon: Smartphone,
          title: t('settings.permissions.title'),
          note: permissions
            ? t('settings.permissions.count', {
                granted: permissions.count,
                total: permissions.total,
              })
            : undefined,
        },
      ]
    : [];

  return (
    <Page title={t('settings.title')}>
      {/* PC: dua kolom supaya tidak menyisakan ruang kosong lebar di kanan. */}
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-8">
          <LinkRows
            id="settings-account"
            title={t('settings.account.title')}
            back="/settings"
            items={[
              {
                to: '/profile',
                icon: CircleUserRound,
                title: profile?.display_name || t('profile.title'),
                note: t('profile.settingsNote'),
              },
              {
                to: '/settings/account',
                icon: KeyRound,
                title: t('account.title'),
                note: session?.email,
              },
              {
                to: '/settings/sync',
                icon: RefreshCw,
                title: t('sync.title'),
                note: syncNote,
              },
            ]}
          />
          <LinkRows
            id="settings-features"
            title={t('settings.featuresTitle')}
            back="/settings"
            items={[
              { to: '/settings/schedule', icon: Target, ...feature('focus') },
              { to: '/settings/finance', icon: Wallet, ...feature('finance') },
              { to: '/settings/guard', icon: AlarmClock, ...feature('guard') },
              { to: '/settings/coach', icon: ChartColumn, ...feature('stats') },
            ]}
          />
        </div>
        <LinkRows
          id="settings-app"
          title={t('settings.appTitle')}
          back="/settings"
          items={[
            {
              to: '/settings/reminders',
              icon: Bell,
              title: t('settings.reminders.title'),
              note: t('settings.reminders.note'),
            },
            ...permissionRow,
            {
              to: '/settings/appearance',
              icon: Palette,
              title: t('settings.appearance'),
              note: `${labelOf(THEME_OPTIONS, theme)}, ${labelOf(LANGUAGE_OPTIONS, language)}`,
            },
            { to: '/settings/help', icon: CircleHelp, title: t('help.title') },
          ]}
        />
      </div>
    </Page>
  );
}
