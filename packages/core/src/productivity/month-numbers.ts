import type { LocalDay } from '../time';
import { toLocalDay } from '../time';
import { activeSeconds, type SessionCounters } from './session';

export interface MonthNumbers {
  focusSeconds: number;
  tasksDone: number;
  /** Buku yang ditulis sendiri, sejak awal. */
  booksWritten: number;
}

export interface MonthNumbersInput {
  userId: string;
  sessions: readonly (SessionCounters & { user_id: string; activity_type_id: string })[];
  types: readonly { id: string; is_productive: boolean }[];
  cards: readonly { user_id: string; assignee_id: string | null; completed_at: string | null }[];
  notebooks: readonly { user_id: string }[];
  now: Date;
  timeZone: string;
}

/**
 * Angka bulan ini di profil. Teman satu tim melihat hasil fungsi SQL `space_member_profile`, jadi
 * aturannya harus sama: bulan kalender, hanya aktivitas produktif, tugas milik penanggung jawabnya.
 */
export function monthNumbers(input: MonthNumbersInput): MonthNumbers {
  const { userId, now, timeZone } = input;
  const first: LocalDay = `${toLocalDay(now, timeZone).slice(0, 8)}01`;
  const inMonth = (at: Date | string) => toLocalDay(at, timeZone) >= first;
  const productive = new Set(input.types.filter((t) => t.is_productive).map((t) => t.id));
  return {
    focusSeconds: input.sessions
      .filter(
        (s) =>
          s.user_id === userId &&
          productive.has(s.activity_type_id) &&
          new Date(s.started_at) <= now &&
          inMonth(s.started_at),
      )
      .reduce((sum, s) => sum + activeSeconds(s, now), 0),
    tasksDone: input.cards.filter(
      (c) =>
        (c.assignee_id ?? c.user_id) === userId &&
        c.completed_at !== null &&
        inMonth(c.completed_at),
    ).length,
    booksWritten: input.notebooks.filter((n) => n.user_id === userId).length,
  };
}
