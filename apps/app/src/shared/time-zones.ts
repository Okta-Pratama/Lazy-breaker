import { isValidTimeZone, timeZoneOffsetMinutes } from '@lazy-breaker/core';

/** Zona Indonesia, dari barat. */
export const INDONESIA_ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] as const;

/** Dipakai di semua bahasa: Intl bahasa Inggris hanya menulis "GMT+7". */
const SHORT_NAMES: Readonly<Record<string, string>> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Pontianak': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

/** "WIB", atau "GMT+8" untuk zona tanpa nama pendek. */
export function zoneName(timeZone: string, locale: string, at = new Date()): string {
  const known = SHORT_NAMES[timeZone];
  if (known) return known;
  const parts = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' });
  return parts.formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? timeZone;
}

/** "Kuala Lumpur" dari `Asia/Kuala_Lumpur`. */
export function zoneCity(timeZone: string): string {
  return (timeZone.split('/').at(-1) ?? timeZone).replaceAll('_', ' ');
}

/** Untuk disebut di kalimat: "WIB", atau kotanya bila zonanya tanpa nama pendek. */
export function zoneLabel(timeZone: string): string {
  return SHORT_NAMES[timeZone] ?? zoneCity(timeZone);
}

export function deviceTimeZone(): string | null {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return isValidTimeZone(timeZone) ? timeZone : null;
}

/** Zona jam perangkat ini, hanya bila jamnya sekarang berbeda dari zona yang dipakai aplikasi. */
export function differentDeviceZone(timeZone: string, now: Date): string | null {
  const device = deviceTimeZone();
  if (!device) return null;
  const same = timeZoneOffsetMinutes(now, device) === timeZoneOffsetMinutes(now, timeZone);
  return same ? null : device;
}
