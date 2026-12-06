import { RRule } from 'rrule';
import { addDays, dayToFloatingDate, type LocalDay } from '../time';
import type { EventRow, ExceptionRow } from './occurrences';

/** 03 §3.4: Hanya kejadian ini · Ini dan berikutnya · Semua kejadian. */
export type EditScope = 'this' | 'following' | 'all';

/** Kolom yang boleh diubah pengguna; kolom sync (id, user_id, waktu) diurus repository. */
export type EventPatch = Partial<
  Omit<EventRow, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'>
>;
export type NewEventRow = Omit<EventRow, 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'>;
export type ExceptionInput = Pick<
  ExceptionRow,
  'event_id' | 'occurrence_date' | 'action' | 'new_start_time' | 'new_duration_minutes'
>;

export interface EditPlan {
  updates: Array<{ id: string; patch: EventPatch }>;
  creates: NewEventRow[];
  exception: ExceptionInput | null;
}

export interface DeletePlan {
  updates: Array<{ id: string; patch: EventPatch }>;
  /** Event yang di-soft-delete (langkah ikut terhapus oleh FK cascade di server & UI). */
  deleteIds: string[];
  exception: ExceptionInput | null;
}

const THIS_ONLY_FIELDS = new Set<keyof EventPatch>(['start_time', 'duration_minutes']);

function withoutSyncColumns(ev: EventRow): NewEventRow {
  const copy: NewEventRow & Partial<EventRow> = { ...ev };
  delete copy.user_id;
  delete copy.created_at;
  delete copy.updated_at;
  delete copy.deleted_at;
  return copy;
}

/** Sisa COUNT untuk seri baru yang mulai `date` (kejadian sebelumnya sudah dipakai seri lama). */
function remainingCountRule(ev: EventRow, date: LocalDay): string | null {
  if (!ev.rrule) return ev.rrule;
  const body = ev.rrule.replace(/^RRULE:/i, '');
  const options = RRule.parseString(body);
  if (!options.count) return ev.rrule;
  const used = new RRule({ ...options, dtstart: dayToFloatingDate(ev.start_date) }).between(
    dayToFloatingDate(ev.start_date),
    dayToFloatingDate(addDays(date, -1)),
    true,
  ).length;
  return body.replace(/COUNT=\d+/i, `COUNT=${Math.max(1, options.count - used)}`);
}

export function planRecurringEdit(input: {
  event: EventRow;
  /** Langkah Rangkaian Rutinitas milik event ini (disalin ke seri baru pada "ini dan berikutnya"). */
  steps: readonly EventRow[];
  /** Tanggal kejadian yang dipilih pengguna. */
  date: LocalDay;
  scope: EditScope;
  change: EventPatch;
  newId: () => string;
}): EditPlan {
  const { event, steps, date, scope, change, newId } = input;

  if (scope === 'this') {
    const keys = Object.keys(change) as Array<keyof EventPatch>;
    if (keys.some((k) => !THIS_ONLY_FIELDS.has(k))) {
      throw new RangeError('"Hanya kejadian ini" hanya bisa mengubah jam dan durasi');
    }
    return {
      updates: [],
      creates: [],
      exception: {
        event_id: event.id,
        occurrence_date: date,
        action: 'reschedule',
        new_start_time: change.start_time ?? event.start_time ?? '00:00',
        new_duration_minutes: change.duration_minutes ?? null,
      },
    };
  }

  if (scope === 'all' || date <= event.start_date) {
    return { updates: [{ id: event.id, patch: change }], creates: [], exception: null };
  }

  const seriesId = newId();
  const series: NewEventRow = {
    ...withoutSyncColumns(event),
    rrule: remainingCountRule(event, date),
    ...change,
    id: seriesId,
    start_date: date,
    until_date: change.until_date ?? event.until_date,
  };
  const copiedSteps = steps.map((s) => ({
    ...withoutSyncColumns(s),
    id: newId(),
    anchor_event_id: seriesId,
    start_date: date,
  }));
  return {
    updates: [{ id: event.id, patch: { until_date: addDays(date, -1) } }],
    creates: [series, ...copiedSteps],
    exception: null,
  };
}

export function planRecurringDelete(event: EventRow, date: LocalDay, scope: EditScope): DeletePlan {
  if (scope === 'this') {
    return {
      updates: [],
      deleteIds: [],
      exception: {
        event_id: event.id,
        occurrence_date: date,
        action: 'skip',
        new_start_time: null,
        new_duration_minutes: null,
      },
    };
  }
  if (scope === 'all' || date <= event.start_date) {
    return { updates: [], deleteIds: [event.id], exception: null };
  }
  return {
    updates: [{ id: event.id, patch: { until_date: addDays(date, -1) } }],
    deleteIds: [],
    exception: null,
  };
}
