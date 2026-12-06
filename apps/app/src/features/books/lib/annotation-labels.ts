import { locationPage, parseLocation } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';

/** Tautan reader untuk sebuah lokasi anotasi (halaman PDF atau CFI EPUB). */
export function readerHref(bookId: string, location: string): string {
  const parsed = parseLocation(location);
  const page = locationPage(parsed);
  if (page !== null) return `/books/${bookId}/read?page=${String(page)}`;
  if (parsed?.kind === 'cfi') return `/books/${bookId}/read?loc=${encodeURIComponent(parsed.cfi)}`;
  return `/books/${bookId}/read`;
}

export function useLocationLabel() {
  const { t } = useTranslation();
  return (location: string) => {
    const parsed = parseLocation(location);
    if (parsed?.kind === 'book') return t('books.annotations.general');
    const page = locationPage(parsed);
    return page !== null ? t('books.annotations.page', { page }) : t('books.annotations.position');
  };
}
