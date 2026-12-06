import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUiStore, type LanguagePreference, type ThemePreference } from '@/app/stores/ui-store';
import { Page } from '@/shared/Page';
import { ChoiceGroup, type ChoiceOption } from '@/shared/ChoiceGroup';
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

export function Component() {
  const { t } = useTranslation();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);

  return (
    <Page title={t('settings.title')}>
      <div className="flex max-w-2xl flex-col gap-4">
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
        <AccountCard />
        <Card>
          <CardHeader>
            <CardTitle>{t('sync.title')}</CardTitle>
            <CardDescription>{t('sync.settingsDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/settings/sync">{t('sync.settingsLink')}</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('schedule.settings.title')}</CardTitle>
            <CardDescription>{t('schedule.settings.cardDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/settings/schedule">{t('schedule.settings.link')}</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('focus.settings.title')}</CardTitle>
            <CardDescription>{t('focus.settings.cardDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/settings/productivity">{t('focus.settings.link')}</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.otherTitle')}</CardTitle>
            <CardDescription>{t('settings.otherDescription')}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </Page>
  );
}
