import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { useUiStore } from '@/app/stores/ui-store';
import en from './en.json';
import id from './id.json';

export const supportedLanguages = ['id', 'en'] as const;
export type Language = (typeof supportedLanguages)[number];

void i18n.use(initReactI18next).init({
  resources: { id: { translation: id }, en: { translation: en } },
  lng: useUiStore.getState().language,
  fallbackLng: 'id',
  interpolation: { escapeValue: false }, // React sudah meng-escape
  returnNull: false,
});

// Bahasa mengikuti store, jadi pilihan di Pengaturan tersimpan dan langsung berlaku.
useUiStore.subscribe((state, prev) => {
  if (state.language !== prev.language) void i18n.changeLanguage(state.language);
});

document.documentElement.lang = i18n.language;
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

export default i18n;
