/** Logika kartu board (05 §2): tenggat, filter, kolom selesai, dan pengingat tenggat. */
import { checklistItemSchema, type ChecklistItem, type RowOf } from '../schemas';
import { notificationId, type NotificationPlanItem } from '../schedule/notifications';
import { addDays, daysBetween, localTimeOf, zonedDateTimeToInstant } from '../time';
import { productiveDay, weekStart, type DayOptions } from './aggregate';

export type DueStatus = 'overdue' | 'today' | 'week' | 'later';

function dayBoundary(day: string, options: DayOptions): number {
  return zonedDateTimeToInstant(day, options.dayStart.slice(0, 5), options.timeZone).getTime();
}

/** Status tenggat relatif `now`, memakai batas hari pengguna; minggu = sampai Minggu ini. */
export function dueStatus(dueAt: string | null, now: Date, options: DayOptions): DueStatus | null {
  if (dueAt === null) return null;
  const due = Date.parse(dueAt);
  if (due < now.getTime()) return 'overdue';
  const today = productiveDay(now, options);
  if (due < dayBoundary(addDays(today, 1), options)) return 'today';
  if (due < dayBoundary(addDays(weekStart(today), 7), options)) return 'week';
  return 'later';
}

export type DueText = (
  | { kind: 'lateToday' | 'lateYesterday' | 'lateLong' }
  | { kind: 'lateDays'; days: number }
  | { kind: 'today' | 'tomorrow' | 'weekday' | 'date' }
) & {
  /** `false` untuk 23.59: artinya sampai akhir hari itu, jamnya tidak perlu ditulis. */
  timed: boolean;
};

/** Lebih lama dari ini, tanggalnya lebih jelas daripada jumlah harinya. */
const LATE_DAYS_MAX = 13;

/** Cara menyebut tenggat seperti orang bicara: "sejak kemarin", "besok", "Rabu". */
export function describeDue(dueAt: string, now: Date, options: DayOptions): DueText {
  const due = new Date(dueAt);
  const timed = localTimeOf(due, options.timeZone).minutes !== 23 * 60 + 59;
  const apart = daysBetween(productiveDay(now, options), productiveDay(due, options));
  if (due < now) {
    if (apart === 0) return { kind: 'lateToday', timed };
    if (apart === -1) return { kind: 'lateYesterday', timed };
    return -apart <= LATE_DAYS_MAX
      ? { kind: 'lateDays', days: -apart, timed }
      : { kind: 'lateLong', timed };
  }
  if (apart === 0) return { kind: 'today', timed };
  if (apart === 1) return { kind: 'tomorrow', timed };
  return { kind: apart < 7 ? 'weekday' : 'date', timed };
}

export interface TodayTask<T> {
  card: T;
  status: DueStatus | null;
}

/**
 * Tugasku untuk Hari Ini, paling mendesak dulu: yang bertenggat sampai pekan ini, ditambah semua
 * yang ditugaskan ke saya. Kartu tim yang belum ditugaskan hanya milik pembuatnya; kalau tidak,
 * pekerjaan orang lain ikut tampil di daftar semua anggota.
 */
export function tasksForToday<
  T extends Pick<RowOf<'cards'>, 'user_id' | 'assignee_id' | 'due_at' | 'completed_at'>,
>(cards: readonly T[], me: string, now: Date, options: DayOptions): TodayTask<T>[] {
  return cards
    .filter((c) => c.completed_at === null && (c.assignee_id ?? c.user_id) === me)
    .map((card) => ({ card, status: dueStatus(card.due_at, now, options) }))
    .filter(({ card, status }) =>
      status === null || status === 'later' ? card.assignee_id === me : true,
    )
    .sort((a, b) => (a.card.due_at ?? '9999').localeCompare(b.card.due_at ?? '9999'));
}

/** `cards.checklist` dari server/perangkat lain divalidasi; butir rusak dibuang, bukan error. */
export function parseChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = checklistItemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Perubahan `completed_at` saat kartu masuk/keluar kolom selesai. */
export function completionPatch(
  card: { completed_at: string | null },
  toDoneColumn: boolean,
  now: Date,
): { completed_at?: string | null } {
  if (toDoneColumn && card.completed_at === null) return { completed_at: now.toISOString() };
  if (!toDoneColumn && card.completed_at !== null) return { completed_at: null };
  return {};
}

export type FilterableCard = Pick<RowOf<'cards'>, 'labels' | 'priority' | 'due_at'>;

export interface CardFilter {
  /** Kartu harus punya semua label ini. */
  labels?: readonly string[];
  priorities?: readonly number[];
  due?: 'overdue' | 'today' | 'week';
}

export function filterCards<T extends FilterableCard>(
  cards: readonly T[],
  filter: CardFilter,
  now: Date,
  options: DayOptions,
): T[] {
  return cards.filter((card) => {
    if (filter.labels?.some((l) => !card.labels.includes(l))) return false;
    if (filter.priorities?.length && !filter.priorities.includes(card.priority)) return false;
    if (filter.due) {
      const status = dueStatus(card.due_at, now, options);
      if (filter.due === 'week') return status === 'today' || status === 'week';
      return status === filter.due;
    }
    return true;
  });
}

export const CARD_REMINDER_MINUTES = 60;
const MINUTE = 60_000;

/** Pengingat kartu bertenggat (1 jam sebelum) untuk perencana notifikasi Jadwal. */
export function planCardReminders(
  cards: readonly Pick<RowOf<'cards'>, 'id' | 'title' | 'due_at' | 'completed_at' | 'deleted_at'>[],
  opts: { now: Date; horizonDays: number },
): NotificationPlanItem[] {
  const now = opts.now.getTime();
  const horizon = now + opts.horizonDays * 24 * 60 * MINUTE;
  return cards.flatMap((card) => {
    if (card.due_at === null || card.completed_at !== null || card.deleted_at !== null) return [];
    const due = Date.parse(card.due_at);
    const at = due - CARD_REMINDER_MINUTES * MINUTE;
    if (at <= now || at > horizon) return [];
    const key = `card:${card.id}`;
    return [
      {
        id: notificationId(key, CARD_REMINDER_MINUTES),
        occurrenceKey: key,
        kind: 'card' as const,
        channel: 'jadwal' as const,
        title: card.title,
        offsetMinutes: CARD_REMINDER_MINUTES,
        at: new Date(at).toISOString(),
        startsAt: card.due_at,
        durationMinutes: 0,
        actions: [],
      },
    ];
  });
}
