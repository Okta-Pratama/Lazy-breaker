import { WEEKDAYS, type LocalDay, type RepeatSpec } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useRepository } from '@/app/data/hooks';
import { draftToFields, minutesBetween, newDraft, type Category } from './draft';
import { useScheduleContext } from './hooks';

export interface NewEvent {
  title: string;
  day: LocalDay;
  /** Hari ISO 1-7 yang berulang tiap minggu; kosong = sekali. */
  weekly: readonly number[];
  start: string;
  end: string;
}

const TOPICS: readonly [RegExp, Category][] = [
  [/\b(?:kuliah|kelas|praktikum|lecture)\b/i, 'kuliah'],
  [/\b(?:belajar|les|study)\b/i, 'belajar'],
  [/\b(?:kerja|shift|kantor|work)\b/i, 'kerja'],
  [/\b(?:olahraga|futsal|lari|gym|renang|badminton)\b/i, 'olahraga'],
  [/\b(?:ngaji|pengajian|ibadah|gereja)\b/i, 'ibadah'],
];

/** Menambah jadwal tanpa formulir. Isian lainnya memakai bawaan formulirnya. */
export function useAddEvent(): ((event: NewEvent) => Promise<void>) | undefined {
  const ctx = useScheduleContext();
  const events = useRepository('events');
  return useMemo(() => {
    if (!ctx || !events) return undefined;
    return async ({ title, day, weekly, start, end }) => {
      const draft = newDraft({ day, time: start }, ctx.settings.defaultReminderOffsets);
      const days = WEEKDAYS.filter((_, i) => weekly.includes(i + 1));
      const repeat: RepeatSpec | null =
        days.length === 0
          ? null
          : days.length === 7
            ? { freq: 'daily', interval: 1 }
            : { freq: 'weekly', interval: 1, days };
      await events.create(
        draftToFields(
          {
            ...draft,
            title,
            // Kuncinya sengaja tidak ikut kategori: mengunci aplikasi harus dipilih sendiri.
            category: TOPICS.find(([words]) => words.test(title))?.[1] ?? draft.category,
            durationMinutes: minutesBetween(start, end),
            repeat,
          },
          ctx.timeZone,
        ),
      );
    };
  }, [ctx, events]);
}
