import type { AlarmMute } from '@lazy-breaker/core';
import { formatRing, type RingContext } from './format';

/** "Getar saja, sampai besok 12.00" atau "Diam total, sampai dinyalakan lagi". */
export function muteText(mute: AlarmMute, ctx: RingContext): string {
  const mode = ctx.t(`wakeup.mute.modeChoice.${mute.mode}`);
  if (!mute.until) return ctx.t('wakeup.mute.activeManual', { mode });
  return ctx.t('wakeup.mute.activeUntil', { mode, time: formatRing(new Date(mute.until), ctx) });
}
