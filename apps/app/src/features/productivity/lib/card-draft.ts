import {
  checklistRows,
  newId,
  parseChecklists,
  type Checklist,
  type RowOf,
} from '@lazy-breaker/core';
import type { UpdatePatch } from '@lazy-breaker/db';
import { fromDateTimeInput, parseLabels } from './format';
import { clockParts } from './log-draft';

/** Isian detail tugas, sebelum disimpan. */
export interface CardDraft {
  title: string;
  /** Tanggal tenggat; `clock` boleh kosong, artinya sampai akhir hari itu. */
  day: string;
  clock: string;
  priority: '1' | '2' | '3';
  columnId: string;
  assigneeId: string;
  checklists: Checklist[];
  /** Butir yang sudah diketik per checklist, tetapi "Tambah" belum ditekan. */
  newItems: Record<string, string>;
  description: string;
  labels: string[];
  newLabel: string;
  estimate: string;
  activityTypeId: string;
  bookId: string;
  design: { whiteboardId: string | null; frameId: string | null };
}

export type CardError = 'title' | 'due' | 'estimate';

const END_OF_DAY = '23:59';

export function cardDraft(card: RowOf<'cards'>, timeZone: string): CardDraft {
  const { day, clock } = clockParts(card.due_at, timeZone);
  return {
    title: card.title,
    day,
    clock: clock === END_OF_DAY ? '' : clock,
    priority: String(card.priority) as CardDraft['priority'],
    columnId: card.column_id,
    assigneeId: card.assignee_id ?? '',
    checklists: parseChecklists(card.checklist),
    newItems: {},
    description: card.description ?? '',
    labels: card.labels,
    newLabel: '',
    estimate: card.estimate_minutes ? String(card.estimate_minutes) : '',
    activityTypeId: card.activity_type_id ?? '',
    bookId: card.linked_book_id ?? '',
    design: { whiteboardId: card.linked_whiteboard_id, frameId: card.linked_whiteboard_frame_id },
  };
}

export function addItem(list: Checklist, text: string, now: Date): Checklist {
  const clean = text.trim().slice(0, 200);
  if (!clean) return list;
  const item = { id: newId(now.getTime()), text: clean, done: false };
  return { ...list, items: [...list.items, item] };
}

/** Beberapa label sekaligus boleh dipisah koma. */
export function addLabels(list: string[], text: string): string[] {
  return [...new Set([...list, ...parseLabels(text)])];
}

const minutesOf = (text: string): number | null | undefined => {
  if (text.trim() === '') return null;
  const value = Number(text);
  return Number.isInteger(value) && value > 0 ? value : undefined;
};

const dueOf = ({ day, clock }: CardDraft, timeZone: string): string | null | undefined => {
  if (day === '') return clock === '' ? null : undefined;
  return fromDateTimeInput(`${day}T${clock || END_OF_DAY}`, timeZone);
};

export function cardErrors(draft: CardDraft): CardError[] {
  const errors: CardError[] = [];
  if (draft.title.trim() === '') errors.push('title');
  if (draft.day === '' && draft.clock !== '') errors.push('due');
  if (minutesOf(draft.estimate) === undefined) errors.push('estimate');
  return errors;
}

/**
 * Hanya yang benar-benar diubah: tugas tim bisa dibuka dua orang sekaligus, dan menyimpan semuanya
 * akan menimpa perubahan yang lain. Isian yang salah dilewati (nilai lamanya bertahan).
 */
export function cardPatch(
  before: CardDraft,
  draft: CardDraft,
  timeZone: string,
  now: Date,
): UpdatePatch<'cards'> {
  const changed = (...keys: (keyof CardDraft)[]) =>
    keys.some((key) => JSON.stringify(before[key]) !== JSON.stringify(draft[key]));
  const patch: UpdatePatch<'cards'> = {};
  const title = draft.title.trim();
  if (changed('title') && title) patch.title = title;
  if (changed('day', 'clock')) {
    const due = draft.day === '' ? null : dueOf(draft, timeZone);
    if (due !== undefined) patch.due_at = due;
  }
  if (changed('priority')) patch.priority = Number(draft.priority);
  if (changed('assigneeId')) patch.assignee_id = draft.assigneeId || null;
  if (changed('checklists', 'newItems')) {
    patch.checklist = checklistRows(
      draft.checklists.map((list) => addItem(list, draft.newItems[list.id] ?? '', now)),
    );
  }
  if (changed('description')) {
    patch.description = draft.description.trim() === '' ? null : draft.description;
  }
  if (changed('labels', 'newLabel')) patch.labels = addLabels(draft.labels, draft.newLabel);
  if (changed('estimate')) {
    const minutes = minutesOf(draft.estimate);
    if (minutes !== undefined) patch.estimate_minutes = minutes;
  }
  if (changed('activityTypeId')) patch.activity_type_id = draft.activityTypeId || null;
  if (changed('bookId')) patch.linked_book_id = draft.bookId || null;
  if (changed('design')) {
    patch.linked_whiteboard_id = draft.design.whiteboardId;
    patch.linked_whiteboard_frame_id = draft.design.frameId;
  }
  return patch;
}
