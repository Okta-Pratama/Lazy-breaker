import {
  MEETING_CATEGORY,
  toLocalDay,
  type AutoSilenceSettings,
  type MeetingEntry,
  type QuietMode,
  type RowOf,
} from '@lazy-breaker/core';
import type { TFunction } from 'i18next';

/** Urutan tampil: yang paling sering perlu tenang lebih dulu. `sholat` bukan kategori jadwal. */
export const SILENCE_CATEGORIES = [
  'kuliah',
  'belajar',
  'kerja',
  'rapat',
  'sholat',
  'ibadah',
  'tidur',
  'organisasi',
  'olahraga',
  'pribadi',
] as const;

export type SilenceCategory = (typeof SILENCE_CATEGORIES)[number];

export interface SilenceChoice {
  category: SilenceCategory;
  /** Banyaknya jadwal atau rapat; untuk `sholat` banyaknya waktu sholat. */
  count: number;
}

/** Jadwal yang masih akan terjadi. Langkah rutinitas ikut jadwal induknya. */
export function upcomingEvents(events: readonly RowOf<'events'>[], now: Date): RowOf<'events'>[] {
  return events.filter((e) => e.is_active && e.kind !== 'step' && isUpcoming(e, now));
}

/** Rapat tim yang masih akan terjadi dan tidak kutolak. */
export function upcomingMeetings(meetings: readonly MeetingEntry[], now: Date): MeetingEntry[] {
  return meetings.filter((m) => m.answer !== 'no' && isUpcoming(m.meeting, now));
}

function isUpcoming(
  e: Pick<RowOf<'events'>, 'rrule' | 'start_date' | 'until_date' | 'timezone'>,
  now: Date,
): boolean {
  const last = e.rrule === null ? e.start_date : e.until_date;
  return last === null || last >= toLocalDay(now, e.timezone);
}

/** Kategori yang benar-benar punya jadwal; memilih yang lain tidak akan berpengaruh apa pun. */
export function silenceChoices(
  upcoming: readonly RowOf<'events'>[],
  prayers: number,
  meetings = 0,
): SilenceChoice[] {
  return SILENCE_CATEGORIES.map((category) => ({
    category,
    count:
      category === 'sholat'
        ? prayers
        : category === MEETING_CATEGORY
          ? meetings
          : // Jadwal sepanjang hari tidak ikut kategorinya (`soundModeFor`).
            upcoming.filter((e) => e.category === category && !e.all_day).length,
  })).filter((choice) => choice.count > 0);
}

export function categoryName(category: string, t: TFunction): string {
  return category === 'sholat' ? t('guard.silence.prayer') : t(`schedule.categories.${category}`);
}

/** Jadwal yang dipilih satu per satu dan masih ada. */
export function silencedEvents(
  settings: AutoSilenceSettings,
  events: readonly RowOf<'events'>[],
): RowOf<'events'>[] {
  return events.filter((e) => settings.events[e.id] !== undefined);
}

/** "Kuliah, kerja, dan tidur"; lebih dari tiga: "Kuliah, kerja, dan 3 lainnya". */
export function silenceSummary(
  settings: AutoSilenceSettings,
  events: readonly RowOf<'events'>[],
  choices: readonly SilenceChoice[],
  locale: string,
  t: TFunction,
): string {
  const shown = choices.map((c) => c.category).filter((c) => settings.categories[c]);
  const names = [
    ...shown.map((c, i) => {
      const name = categoryName(c, t);
      return i === 0 ? name : name.toLocaleLowerCase(locale);
    }),
    ...silencedEvents(settings, events)
      .filter((e) => settings.events[e.id] !== 'normal')
      .map((e) => e.title),
  ];
  if (names.length === 0) return t('guard.silence.empty');
  if (names.length <= 3) return new Intl.ListFormat(locale, { type: 'conjunction' }).format(names);
  return t('guard.silence.more', { names: names.slice(0, 2).join(', '), count: names.length - 2 });
}

/** Pilihan baru dari daftar centang; suara yang sudah diatur dipertahankan. */
export function applySelection(
  settings: AutoSilenceSettings,
  categories: ReadonlySet<string>,
  eventIds: ReadonlySet<string>,
): Pick<AutoSilenceSettings, 'categories' | 'events'> {
  const pick = (ids: ReadonlySet<string>, old: Readonly<Record<string, QuietMode | 'normal'>>) =>
    [...ids].map((id) => {
      const before = old[id];
      return [id, before === undefined || before === 'normal' ? 'silent' : before] as const;
    });
  // "Biasa" berarti sengaja dikecualikan dari kategorinya; jangan hilang karena tidak dicentang.
  const exempt = Object.entries(settings.events).filter(
    ([id, mode]) => mode === 'normal' && !eventIds.has(id),
  );
  return {
    categories: Object.fromEntries(pick(categories, settings.categories)),
    events: Object.fromEntries([...exempt, ...pick(eventIds, settings.events)]),
  };
}
