import type { LanguagePreference, ThemePreference } from '@/app/stores/ui-store';
import type { ChoiceOption } from '@/shared/ChoiceGroup';

export const THEME_OPTIONS: ChoiceOption<ThemePreference>[] = [
  { value: 'system', labelKey: 'settings.themeSystem' },
  { value: 'light', labelKey: 'settings.themeLight' },
  { value: 'dark', labelKey: 'settings.themeDark' },
];

export const LANGUAGE_OPTIONS: ChoiceOption<LanguagePreference>[] = [
  { value: 'id', labelKey: 'settings.languageId' },
  { value: 'en', labelKey: 'settings.languageEn' },
];
