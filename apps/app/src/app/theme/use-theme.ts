import { useEffect } from 'react';
import { useUiStore } from '../stores/ui-store';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Menyinkronkan kelas `dark` di <html> dengan pilihan tema dan tema sistem. */
export function useTheme(): void {
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    if (theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}
