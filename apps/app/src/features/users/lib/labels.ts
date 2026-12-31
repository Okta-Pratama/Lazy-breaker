import { addDays, toLocalDay, type ManagedUser } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useProfile } from '@/app/data/hooks';

const DEFAULT_ZONE = 'Asia/Jakarta';

/** "Hari ini", "Kemarin", atau "12 Des 2026" di zona waktu admin. */
export function dayLabel(
  iso: string,
  now: Date,
  timeZone: string,
  locale: string,
  t: TFunction,
  /** `inline`: di tengah kalimat, jadi tanpa huruf besar. */
  style: 'start' | 'inline' = 'start',
): string {
  const day = toLocalDay(iso, timeZone);
  const today = toLocalDay(now, timeZone);
  const low = style === 'inline';
  if (day === today) return t(low ? 'users.when.todayLow' : 'users.when.today');
  if (day === addDays(today, -1)) {
    return t(low ? 'users.when.yesterdayLow' : 'users.when.yesterday');
  }
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

/** Tulisan yang sama di daftar dan di rincian. */
export function useUserLabels() {
  const { t, i18n } = useTranslation();
  const timeZone = useProfile()?.timezone ?? DEFAULT_ZONE;
  const locale = i18n.language;
  const day = (iso: string, style?: 'start' | 'inline') =>
    dayLabel(iso, new Date(), timeZone, locale, t, style);
  const usage = (photos: number, messages: number) =>
    photos + messages === 0
      ? t('users.unused')
      : t('users.usage', {
          photos: t('assistant.limits.photoCount', { count: photos }),
          messages: t('assistant.limits.messageCount', { count: messages }),
        });
  return {
    day,
    moment: (iso: string) =>
      t('users.when.at', {
        day: day(iso),
        time: new Intl.DateTimeFormat(locale, {
          timeZone,
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(new Date(iso)),
      }),
    usage,
    today: (user: ManagedUser) =>
      user.disabled ? t('users.stopped') : usage(user.photosToday, user.messagesToday),
  };
}
