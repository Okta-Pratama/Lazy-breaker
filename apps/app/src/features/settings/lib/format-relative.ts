import type { TFunction } from 'i18next';

/** "baru saja", lalu "2 menit yang lalu", sesuai bahasa aplikasi. Detiknya tidak dihitung. */
export function formatRelative(iso: string, locale: string, t: TFunction): string {
  const seconds = Math.round((Date.parse(iso) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return t('common.justNow');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}
