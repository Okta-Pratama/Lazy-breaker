/**
 * Tautan "jadwal baru yang sudah terisi" untuk fitur lain (AI Coach "Terapkan" saran add_event) dan
 * contoh jadwal pertama. Hanya mengisi form; tidak ada yang tersimpan sebelum pengguna menekan Simpan.
 */
import { addDays, WEEKDAYS, type LocalDay, type Weekday } from '@lazy-breaker/core';
import { isDay } from './calendar-address';
import { CATEGORIES, categoryDefaults, weekdayOf, type EventDraft } from './draft';

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface ScheduleDraftPrefill {
  title: string;
  startTime: string;
  durationMinutes: number;
}

/** Saran AI Coach berulang setiap minggu di hari yang sama. */
export function newScheduleLink(prefill: ScheduleDraftPrefill): string {
  return scheduleLink({ ...prefill, repeat: 'weekly' });
}

export function scheduleLink(
  prefill: Partial<ScheduleDraftPrefill> & {
    category?: string;
    /** `weekly`: hari yang sama dengan tanggal mulainya. */
    repeat?: 'weekly' | readonly Weekday[];
    day?: LocalDay;
  },
): string {
  const { title, startTime, durationMinutes, category, repeat, day } = prefill;
  const params = new URLSearchParams();
  if (title) params.set('title', title);
  if (category) params.set('category', category);
  if (day) params.set('day', day);
  if (startTime) params.set('start', startTime);
  if (durationMinutes) params.set('duration', String(durationMinutes));
  if (repeat) params.set('days', repeat === 'weekly' ? repeat : repeat.join());
  const query = params.toString();
  return query ? `/schedule/new?${query}` : '/schedule/new';
}

/** Nilai dari URL divalidasi; yang tidak sah diabaikan (form memakai bawaan). */
export function prefillFromParams(params: URLSearchParams, draft: EventDraft): EventDraft {
  const next = { ...draft };
  const title = params.get('title')?.trim();
  if (title) next.title = title.slice(0, 60);
  const category = CATEGORIES.find((c) => c !== 'tidur' && c === params.get('category'));
  if (category) Object.assign(next, { category, ...categoryDefaults(category) });
  const start = params.get('start');
  if (start && CLOCK.test(start)) {
    next.startTime = start;
    // Isian awalnya sudah jam terdekat yang belum lewat; yang lebih pagi dari itu berarti besok.
    if (!params.has('day') && start < draft.startTime) next.startDate = addDays(draft.startDate, 1);
  }
  const duration = Number(params.get('duration'));
  if (Number.isInteger(duration) && duration >= 5 && duration <= 720)
    next.durationMinutes = duration;
  const days = params.get('days');
  // `kind=routine` ada di tautan lama (pengingat dan saran yang sudah tersimpan).
  if (days === 'weekly' || (!days && params.get('kind') === 'routine')) {
    next.repeat = { freq: 'weekly', interval: 1, days: [weekdayOf(next.startDate)] };
  } else if (days) {
    const chosen = WEEKDAYS.filter((d) => days.split(',').includes(d));
    if (chosen.length > 0) next.repeat = { freq: 'weekly', interval: 1, days: chosen };
  }
  return next;
}

/** Hari yang diminta tautannya, mis. hari yang sedang dilihat di kalender. */
export function dayFromParams(params: URLSearchParams): LocalDay | undefined {
  const day = params.get('day');
  return isDay(day) ? day : undefined;
}
