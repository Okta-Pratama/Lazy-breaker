import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';
export type LanguagePreference = 'id' | 'en';

interface UiState {
  theme: ThemePreference;
  language: LanguagePreference;
  /** Garis bantu di papan tulis: benda menempel ke benda lain saat ditarik. */
  boardGuides: boolean;
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: LanguagePreference) => void;
  setBoardGuides: (on: boolean) => void;
}

/** Kunci yang juga dibaca skrip inline di index.html untuk mencegah kilatan tema. */
export const UI_STORE_KEY = 'lb-ui';

// localStorage bisa melempar error (mode privat, kuota penuh). Preferensi UI tidak penting
// sampai harus membuat aplikasi crash, jadi kegagalan diabaikan dan state tetap di memori.
export const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      // abaikan
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      // abaikan
    }
  },
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      language: 'id',
      boardGuides: true,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setBoardGuides: (boardGuides) => set({ boardGuides }),
    }),
    {
      name: UI_STORE_KEY,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: ({ theme, language, boardGuides }) => ({ theme, language, boardGuides }),
    },
  ),
);
