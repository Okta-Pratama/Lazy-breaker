import { z } from 'zod';
import { addDays, dayOfWeek, daysBetween, parseClock, type LocalDay } from '../time';
import { isRealDay } from './draft';

/** Paling banyak dalam satu pesan; lebih dari ini sulit diperiksa sebelum disimpan. */
export const MAX_PLANS = 5;
export const MAX_PLAN_TITLE = 120;
/** Lebih jauh dari ini hampir pasti salah baca. */
const FARTHEST_DAYS = 730;

export const PLAN_KINDS = ['task', 'event', 'alarm'] as const;
export type PlanKind = (typeof PLAN_KINDS)[number];

/**
 * Rancangan tugas, jadwal, atau alarm. Satu bentuk untuk ketiganya supaya jenisnya bisa diganti di
 * layar tanpa kehilangan isian lain. Belum tersimpan sampai pengguna menekan Simpan.
 */
export interface PlanDraft {
  kind: PlanKind;
  /** Alarm boleh tanpa nama. */
  title: string;
  /** Tenggat, hari jadwal atau alarmnya, atau hari pertama bila berulang. */
  day: LocalDay | null;
  /** Hari ISO 1-7 yang berulang tiap minggu; kosong = sekali. Selalu kosong untuk tugas. */
  weekly: number[];
  time: string | null;
  /** Jam selesai; hanya jadwal. */
  end: string | null;
}

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** `column` = urutan di `columns` permintaan, mulai dari 0. */
export const planItemSchema = z.object({
  kind: z.enum(PLAN_KINDS),
  title: z.string().max(MAX_PLAN_TITLE),
  day: z.string().refine(isRealDay).nullable(),
  weekly: z.array(z.number().int().min(1).max(7)).max(7),
  time: clock.nullable(),
  end: clock.nullable(),
  column: z.number().int().nonnegative().nullable(),
});
export type PlanItem = z.infer<typeof planItemSchema>;

/** Hari ISO: 1 = Senin sampai 7 = Minggu. */
export const isoWeekday = (day: LocalDay) => dayOfWeek(day) || 7;

/** Hari pertama yang cocok dengan pengulangannya, mulai dari `from`. */
export function firstWeekly(weekly: readonly number[], from: LocalDay): LocalDay {
  for (let i = 0; i < 7; i += 1) {
    const day = addDays(from, i);
    if (weekly.includes(isoWeekday(day))) return day;
  }
  return from;
}

/** Jam dinding pengguna sekarang. */
export interface LocalNow {
  today: LocalDay;
  minutes: number;
}

export type PlanProblem = 'title' | 'time' | 'day' | 'past' | 'far';

/** Yang harus dibetulkan sebelum bisa disimpan; `null` = siap. */
export function planProblem(draft: PlanDraft, { today, minutes }: LocalNow): PlanProblem | null {
  const { kind, day, time, weekly } = draft;
  if (kind !== 'alarm' && draft.title.trim() === '') return 'title';
  if (kind !== 'task' && time === null) return 'time';
  if (day === null) return kind === 'task' || weekly.length > 0 ? null : 'day';
  if (daysBetween(today, day) > FARTHEST_DAYS) return 'far';
  // Yang berulang tetap ada gunanya walau hari pertamanya sudah lewat jamnya.
  if (weekly.length > 0) return null;
  if (day < today) return 'past';
  return day === today && time !== null && parseClock(time) <= minutes ? 'past' : null;
}

/** Buang isian yang tidak dipunyai jenisnya, supaya yang tersimpan sama dengan yang terlihat. */
export function tidyPlan(draft: PlanDraft): PlanDraft {
  const title = draft.title.trim();
  if (draft.kind === 'task') return { ...draft, title, weekly: [], end: null };
  return { ...draft, title, end: draft.kind === 'event' ? draft.end : null };
}
