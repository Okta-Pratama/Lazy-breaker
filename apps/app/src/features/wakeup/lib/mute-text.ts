import type { AlarmMute } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatRing } from './format';

/** "Getar saja, sampai besok 12.00" atau "Diam total, sampai dinyalakan lagi". */
export function muteText(
  mute: AlarmMute,
  now: Date,
  timeZone: string,
  locale: string,
  t: TFunction,
): string {
  const mode = t(`wakeup.mute.modeChoice.${mute.mode}`);
  if (!mute.until) return t('wakeup.mute.activeManual', { mode });
  const time = formatRing(new Date(mute.until), now, timeZone, locale, t);
  return t('wakeup.mute.activeUntil', { mode, time });
}
