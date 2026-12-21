import { useTranslation } from 'react-i18next';

/** Daftar teks dari i18n (nilai berupa array); kunci yang bukan array dianggap kosong. */
export function useStringList(key: string): string[] {
  const { t } = useTranslation();
  const value = t(key, { returnObjects: true }) as unknown;
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}
