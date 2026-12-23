import { Card, CardContent, CardHeader, CardTitle } from '@lazy-breaker/ui';
import {
  CalendarClock,
  ChevronRight,
  CircleHelp,
  CircleUserRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUiStore, type LanguagePreference, type ThemePreference } from '@/app/stores/ui-store';
import { ChoiceGroup, type ChoiceOption } from '@/shared/ChoiceGroup';
import { Page } from '@/shared/Page';
import { AccountCard } from '../components/AccountCard';

const themeOptions: ChoiceOption<ThemePreference>[] = [
  { value: 'system', labelKey: 'settings.themeSystem' },
  { value: 'light', labelKey: 'settings.themeLight' },
  { value: 'dark', labelKey: 'settings.themeDark' },
];

const languageOptions: ChoiceOption<LanguagePreference>[] = [
  { value: 'id', labelKey: 'settings.languageId' },
  { value: 'en', labelKey: 'settings.languageEn' },
];

/** Pengaturan per fitur: satu baris per halaman, seperti daftar pengaturan di HP. */
const SECTIONS: { to: string; icon: LucideIcon; title: string; description: string }[] = [
  {
    to: '/settings/account',
    icon: CircleUserRound,
    title: 'account.title',
    description: 'account.description',
  },
  {
    to: '/settings/schedule',
    icon: CalendarClock,
    title: 'schedule.settings.title',
    description: 'schedule.settings.cardDescription',
  },
  {
    to: '/settings/productivity',
    icon: Target,
    title: 'focus.settings.title',
    description: 'focus.settings.cardDescription',
  },
  {
    to: '/settings/guard',
    icon: ShieldCheck,
    title: 'guard.settings.title',
    description: 'guard.settings.cardDescription',
  },
  {
    to: '/settings/finance',
    icon: Wallet,
    title: 'finance.settings.title',
    description: 'finance.settings.cardDescription',
  },
  {
    to: '/settings/coach',
    icon: Sparkles,
    title: 'coach.settings.title',
    description: 'coach.settings.cardDescription',
  },
  {
    to: '/settings/sync',
    icon: RefreshCw,
    title: 'sync.title',
    description: 'sync.settingsDescription',
  },
  {
    to: '/settings/help',
    icon: CircleHelp,
    title: 'help.title',
    description: 'help.description',
  },
];

export function Component() {
  const { t } = useTranslation();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);

  return (
    <Page title={t('settings.title')} description={t('settings.subtitle')}>
      {/* PC: dua kolom supaya tidak menyisakan ruang kosong lebar di kanan. */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.appearance')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <ChoiceGroup
              name="theme"
              legend={t('settings.theme')}
              options={themeOptions}
              value={theme}
              onChange={setTheme}
            />
            <ChoiceGroup
              name="language"
              legend={t('settings.language')}
              options={languageOptions}
              value={language}
              onChange={setLanguage}
            />
          </CardContent>
        </Card>

        <nav
          aria-label={t('settings.featuresTitle')}
          className="lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <h2 className="mb-3 px-1 text-[13px] font-semibold text-muted-foreground">
            {t('settings.featuresTitle')}
          </h2>
          <ul className="divide-y overflow-hidden rounded-lg border bg-card">
            {SECTIONS.map(({ to, icon: Icon, title, description }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex min-h-[68px] items-center gap-3.5 px-5 py-3.5 outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-sand-soft">
                    <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold">{t(title)}</span>
                    <span className="block text-[13px] text-muted-foreground">
                      {t(description)}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <AccountCard />
      </div>
    </Page>
  );
}
