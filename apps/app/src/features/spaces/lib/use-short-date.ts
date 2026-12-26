import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

/** "12 Des 2026" dengan spasi yang tidak bisa putus, supaya tanggalnya tidak terbelah dua baris. */
export function useShortDate(): (iso: string) => string {
  const { i18n } = useTranslation();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
    return (iso) => format.format(new Date(iso)).replaceAll(' ', '\u00a0');
  }, [i18n.language]);
}
