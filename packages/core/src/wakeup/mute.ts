import type { WakeupSettings } from '../schemas';
import { addDays, toLocalDay, zonedDateTimeToInstant } from '../time';

export type AlarmMute = NonNullable<WakeupSettings['alarmMute']>;
export type MuteChoice = 'hours' | 'tomorrow' | 'manual';

const MUTE_HOURS = 8;
/** Siang, bukan pagi: alarm Subuh besok justru yang paling perlu dibungkam di rumah sakit. */
const TOMORROW_CLOCK = '12:00';

/** Batas akhir untuk pilihan di layar; `null` = sampai dinyalakan lagi. */
export function muteUntil(choice: MuteChoice, now: Date, timeZone: string): string | null {
  if (choice === 'manual') return null;
  if (choice === 'hours') return new Date(now.getTime() + MUTE_HOURS * 3_600_000).toISOString();
  const tomorrow = addDays(toLocalDay(now, timeZone), 1);
  return zonedDateTimeToInstant(tomorrow, TOMORROW_CLOCK, timeZone).toISOString();
}

/** Bungkam yang masih berlaku pada `now`. */
export function activeMute(mute: AlarmMute | null, now: Date): AlarmMute | null {
  if (!mute) return null;
  return mute.until === null || Date.parse(mute.until) > now.getTime() ? mute : null;
}
