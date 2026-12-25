import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Nama halaman di tab peramban, supaya beberapa tab Lazybreaker bisa dibedakan (T77). Lewat efek,
 * bukan `<title>` React: elemen title di index.html sudah ada lebih dulu dan akan tetap menang.
 */
export function useDocumentTitle(title: string | undefined): void {
  const app = useTranslation().t('app.name');
  useEffect(() => {
    if (!title) return undefined;
    document.title = `${title} · ${app}`;
    return () => {
      document.title = app;
    };
  }, [title, app]);
}
