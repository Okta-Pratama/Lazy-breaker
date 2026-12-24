import { Card, CardContent } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/app/stores/ui-store';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Page } from '@/shared/Page';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../lib/appearance';

/** Pengaturan › Tampilan dan bahasa. */
export function Component() {
  const { t } = useTranslation();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  return (
    <Page title={t('settings.appearance')} backTo="/settings">
      <Card className="max-w-2xl">
        <CardContent className="flex flex-col gap-6 pt-6">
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
        </CardContent>
      </Card>
    </Page>
  );
}
