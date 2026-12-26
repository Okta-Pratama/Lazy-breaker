import { addDays, type LocalDay } from '@lazy-breaker/core';

/**
 * Keadaan kalender disimpan di alamatnya, supaya Kembali dari sebuah jadwal pulang ke tampilan dan
 * tanggal yang sama. Nama `view` sudah dipakai tab Produktif.
 */
export type CalendarShow = 'week' | 'agenda' | 'month';
export const CALENDAR_SHOWS: readonly CalendarShow[] = ['week', 'agenda', 'month'];
/** Agenda dibuka sepekan demi sepekan; 30 hari sekaligus sampai 25 layar panjangnya (T44). */
export const AGENDA_STEP = 7;
const MAX_AGENDA_DAYS = 90;

export interface CalendarAddress {
  show: CalendarShow;
  /** `null` = hari ini. */
  day: LocalDay | null;
  /** Panjang agenda. */
  days: number;
}

export function isDay(text: string | null): text is LocalDay {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export function readCalendar(params: URLSearchParams): CalendarAddress {
  const day = params.get('day');
  const days = Number(params.get('days'));
  return {
    show: CALENDAR_SHOWS.find((v) => v === params.get('show')) ?? 'week',
    day: isDay(day) ? day : null,
    days: Number.isInteger(days)
      ? Math.min(MAX_AGENDA_DAYS, Math.max(AGENDA_STEP, days))
      : AGENDA_STEP,
  };
}

/** Yang bawaan tidak ditulis, jadi alamatnya tetap pendek. */
export function writeCalendar(
  params: URLSearchParams,
  { show, day, days }: Partial<CalendarAddress>,
): URLSearchParams {
  const next = new URLSearchParams(params);
  const put = (key: string, value: string | null) =>
    value === null ? next.delete(key) : next.set(key, value);
  if (show !== undefined) put('show', show === 'week' ? null : show);
  if (day !== undefined) put('day', day);
  if (days !== undefined) put('days', days === AGENDA_STEP ? null : String(days));
  return next;
}

/**
 * Alamat pulang setelah menyimpan jadwal. Bila asalnya kalender, hari jadwal itu ikut dibuka supaya
 * hasilnya langsung terlihat; halaman lain dibiarkan.
 */
export function backToDay(home: string, day: LocalDay, today: LocalDay): string {
  const url = new URL(home, 'http://app');
  const calendar =
    url.pathname === '/schedule' || (url.pathname === '/focus' && !url.searchParams.has('view'));
  if (!calendar) return home;
  const { show, day: shown, days } = readCalendar(url.searchParams);
  const first = shown ?? today;
  if (show === 'agenda' && day >= first && day < addDays(first, days)) return home;
  const query = writeCalendar(url.searchParams, { day: day === today ? null : day }).toString();
  return query ? `${url.pathname}?${query}` : url.pathname;
}
