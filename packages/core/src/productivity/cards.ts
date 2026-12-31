/** Logika kartu board (05 §2): tenggat, filter, kolom selesai, dan pengingat tenggat. */
import { checklistItemSchema, type ChecklistItem, type RowOf } from '../schemas';
import { notificationId, type NotificationPlanItem } from '../schedule/notifications';
import { addDays, daysBetween, localTimeOf, zonedDateTimeToInstant } from '../time';
import { productiveDay, weekStart, type DayOptions } from './aggregate';

const MINUTE = 60_000;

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

type TaskCard = Pick<
  RowOf<'cards'>,
  'user_id' | 'assignee_id' | 'due_at' | 'completed_at' | 'priority' | 'created_at'
>;

/**
 * Semua tugasku yang belum selesai: tenggat terdekat dulu, yang tanpa tenggat di bawah. Kartu tim
 * yang belum ditugaskan hanya milik pembuatnya; kalau tidak, pekerjaan orang lain ikut tampil di
 * daftar semua anggota.
 */
export function myOpenTasks<T extends TaskCard>(
  cards: readonly T[],
  me: string,
  now: Date,
  options: DayOptions,
): TodayTask<T>[] {
  return cards
    .filter((c) => c.completed_at === null && (c.assignee_id ?? c.user_id) === me)
    .sort(
      (a, b) =>
        (a.due_at ? Date.parse(a.due_at) : Infinity) -
          (b.due_at ? Date.parse(b.due_at) : Infinity) ||
        b.priority - a.priority ||
        b.created_at.localeCompare(a.created_at),
    )
    .map((card) => ({ card, status: dueStatus(card.due_at, now, options) }));
}

/**
 * Tugasku untuk Hari Ini, dengan urutan yang sama: yang bertenggat sampai pekan ini, ditambah semua
 * yang ditugaskan ke saya.
 */
export function tasksForToday<T extends TaskCard>(
  cards: readonly T[],
  me: string,
  now: Date,
  options: DayOptions,
): TodayTask<T>[] {
  return myOpenTasks(cards, me, now, options).filter(({ card, status }) =>
    status === null || status === 'later' ? card.assignee_id === me : true,
  );
}

export type QuickDue = 'none' | 'today' | 'tomorrow' | 'week';

/** Tenggat dari pilihan cepat: sampai akhir hari itu, atau akhir pekan ini. */
export function quickDue(choice: QuickDue, now: Date, options: DayOptions): string | null {
  if (choice === 'none') return null;
  const today = productiveDay(now, options);
  const sunday = addDays(weekStart(today), 6);
  const day = {
    today,
    tomorrow: addDays(today, 1),
    // Di hari Minggu, "pekan ini" tinggal hari itu juga; yang dimaksud orang pekan berikutnya.
    week: sunday === today ? addDays(sunday, 7) : sunday,
  }[choice];
  const end = zonedDateTimeToInstant(day, '23:59', options.timeZone);
  // Lewat tengah malam "hari ini" belum berganti, tetapi 23.59-nya sudah lewat.
  return (end > now ? end : new Date(dayBoundary(addDays(day, 1), options) - MINUTE)).toISOString();
}

/** `cards.checklist` dari server/perangkat lain divalidasi; baris rusak dibuang, bukan error. */
function checklistRowsOf(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = checklistItemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Semua butir sebuah tugas tanpa judulnya, untuk menghitung kemajuan. */
export function parseChecklist(value: unknown): ChecklistItem[] {
  return checklistRowsOf(value).filter((row) => !row.title);
}

/** Satu checklist berjudul di dalam tugas. */
export interface Checklist {
  id: string;
  title: string;
  items: ChecklistItem[];
}

/** Butir sebelum judul pertama: checklist lama yang belum punya judul (About #250). */
const UNTITLED_ID = 'untitled';

export function parseChecklists(value: unknown): Checklist[] {
  const lists: Checklist[] = [];
  for (const row of checklistRowsOf(value)) {
    if (row.title) {
      lists.push({ id: row.id, title: row.text, items: [] });
      continue;
    }
    if (lists.length === 0) lists.push({ id: UNTITLED_ID, title: '', items: [] });
    lists.at(-1)?.items.push(row);
  }
  return lists;
}

/** Kebalikan `parseChecklists`: tetap satu daftar rata, supaya kolomnya tidak berubah bentuk. */
export function checklistRows(lists: readonly Checklist[]): ChecklistItem[] {
  return lists.flatMap(({ id, title, items }) => {
    const text = title.trim().slice(0, 200);
    if (id === UNTITLED_ID && text === '') return items;
    return [
      // Id tetapnya hanya penanda; dua perangkat tidak boleh berbagi id judul yang sama.
      {
        id: id === UNTITLED_ID ? `title-${items[0]?.id ?? id}` : id,
        text,
        done: false,
        title: true,
      },
      ...items,
    ];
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

export type FilterableCard = Pick<RowOf<'cards'>, 'labels' | 'priority' | 'due_at' | 'assignee_id'>;

export interface CardFilter {
  /** Kartu harus punya semua label ini. */
  labels?: readonly string[];
  priorities?: readonly number[];
  due?: 'overdue' | 'today' | 'week';
  /** Salah satu dari orang-orang ini; `null` = belum ada yang mengambil. */
  assignees?: readonly (string | null)[];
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
    if (filter.assignees?.length && !filter.assignees.includes(card.assignee_id)) return false;
    if (filter.due) {
      const status = dueStatus(card.due_at, now, options);
      if (filter.due === 'week') return status === 'today' || status === 'week';
      return status === filter.due;
    }
    return true;
  });
}

export const CARD_REMINDER_MINUTES = 60;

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
        channel: 'tugas' as const,
        title: card.title,
        offsetMinutes: CARD_REMINDER_MINUTES,
        at: new Date(at).toISOString(),
        startsAt: card.due_at,
        durationMinutes: 0,
        actions: ['finish' as const],
      },
    ];
  });
}

type FlowColumn = Pick<RowOf<'board_columns'>, 'id' | 'title' | 'is_done_column'>;

const WORKING_NAME = /\b(sedang|dikerjakan|doing|progress)\b/i;
const WAITING_NAME = /\b(akan|belum|to ?do)\b/i;

/**
 * Kolom tujuan saat sebuah kartu mulai dikerjakan, dari kolom papannya yang sudah urut. Papan tidak
 * menandai kolom "sedang dikerjakan", jadi dikenali dari namanya, atau kolom kedua sebelum selesai.
 * `null` = tetap di tempat: kartu hanya boleh maju, dan yang sudah selesai tidak dibuka lagi.
 */
export function workingColumn<T extends FlowColumn>(
  columns: readonly T[],
  currentId: string,
): T | null {
  const open = columns.filter((c) => !c.is_done_column);
  const target =
    open.find((c) => WORKING_NAME.test(c.title) && !WAITING_NAME.test(c.title)) ?? open[1];
  const from = open.findIndex((c) => c.id === currentId);
  return target && from >= 0 && from < open.indexOf(target) ? target : null;
}
