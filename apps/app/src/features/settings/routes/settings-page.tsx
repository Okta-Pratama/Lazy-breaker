import { Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import {
  useUiStore,
  type LanguagePreference,
  type ThemePreference,
} from '@/app/stores/ui-store';
import { Page } from '@/shared/page';

interface Option<T extends string> {
  value: T;
  labelKey: string;
}

const themeOptions: Option<ThemePreference>[] = [
  { value: 'system', labelKey: 'settings.themeSystem' },
  { value: 'light', labelKey: 'settings.themeLight' },
  { value: 'dark', labelKey: 'settings.themeDark' },
];

const languageOptions: Option<LanguagePreference>[] = [
  { value: 'id', labelKey: 'settings.languageId' },
  { value: 'en', labelKey: 'settings.languageEn' },
];

/** Grup pilihan berbentuk segmented control; tetap radio asli supaya bisa dipakai keyboard. */
function ChoiceGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-center rounded-md border px-4 text-sm font-medium transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              value === option.value
                ? 'border-primary bg-accent text-accent-foreground'
                : 'hover:bg-secondary',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {t(option.labelKey)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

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
