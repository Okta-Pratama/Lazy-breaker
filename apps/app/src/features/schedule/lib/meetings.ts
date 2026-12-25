import {
  type LocalDay,
  type MeetingAnswer,
  type MeetingEntry,
  type RowOf,
} from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb } from '@lazy-breaker/db';
import type { TFunction } from 'i18next';
import { useData } from '@/app/data/data-context';
import { draftToFields, eventToDraft, newDraft, validateDraft, type EventDraft } from './draft';

export type MeetingRow = RowOf<'space_meetings'>;
export type MeetingFields = Omit<
  MeetingRow,
  'id' | 'user_id' | 'space_id' | 'created_at' | 'updated_at' | 'deleted_at'
>;
export const ANSWERS: readonly MeetingAnswer[] = ['yes', 'maybe', 'no'];

/** Rapat di semua ruangku beserta jawabanku; dari data lokal, jadi tetap ada tanpa internet. */
export async function readMeetings(
  db: LazyBreakerDb,
  userId: string | undefined,
): Promise<MeetingEntry[]> {
  const [meetings, replies, spaces] = await Promise.all([
    db.rows('space_meetings').toArray(),
    db
      .rows('space_meeting_replies')
      .where('user_id')
      .equals(userId ?? '')
      .toArray(),
    db.rows('spaces').toArray(),
  ]);
  const names = new Map(spaces.filter((s) => s.deleted_at === null).map((s) => [s.id, s.name]));
  const answers = new Map(
    replies.filter((r) => r.deleted_at === null).map((r) => [r.meeting_id, r.answer]),
  );
  return meetings.flatMap((meeting) => {
    const spaceName = names.get(meeting.space_id);
    return meeting.deleted_at === null && spaceName !== undefined
      ? [{ meeting, spaceName, answer: answers.get(meeting.id) ?? null }]
      : [];
  });
}

/** Jawaban semua anggota di satu ruang: id rapat → (id anggota → jawaban). */
export function useMeetingReplies(
  spaceId: string | undefined,
): Map<string, Map<string, MeetingAnswer>> | undefined {
  const { db } = useData();
  return useLiveRows(async () => {
    const rows = await db
      .rows('space_meeting_replies')
      .where('space_id')
      .equals(spaceId ?? '')
      .toArray();
    const map = new Map<string, Map<string, MeetingAnswer>>();
    for (const row of rows) {
      if (row.deleted_at !== null) continue;
      const of = map.get(row.meeting_id) ?? new Map<string, MeetingAnswer>();
      of.set(row.user_id, row.answer);
      map.set(row.meeting_id, of);
    }
    return map;
  }, [db, spaceId]);
}

/** "3 datang, 1 mungkin"; yang nol tidak disebut. `members` menyaring mantan anggota. */
export function describeReplies(
  replies: ReadonlyMap<string, MeetingAnswer> | undefined,
  members: ReadonlySet<string>,
  t: TFunction,
): string {
  const given = [...(replies ?? [])].filter(([id]) => members.has(id)).map(([, answer]) => answer);
  const parts = ANSWERS.map((answer) => ({
    answer,
    count: given.filter((a) => a === answer).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ answer, count }) => t(`meetings.count.${answer}`, { count }));
  return parts.length > 0 ? parts.join(', ') : t('meetings.count.none');
}

/** Isian formulir rapat: waktu dan pengulangannya sama dengan jadwal biasa. */
export interface MeetingDraft {
  event: EventDraft;
  link: string;
}

export function newMeetingDraft(today: LocalDay): MeetingDraft {
  return { event: { ...newDraft('once', today, []), startTime: '09:00' }, link: '' };
}

export function meetingToDraft(row: MeetingRow): MeetingDraft {
  const event = eventToDraft({
    ...row,
    kind: row.rrule ? 'routine' : 'once',
    description: null,
    category: 'pribadi',
    color: null,
    icon: null,
    all_day: false,
    anchor_event_id: null,
    anchor_offset_minutes: null,
    chain_order: null,
    priority: 2,
    guard_mode: 'none',
    reminder_offsets: [],
    is_active: true,
  });
  return { event, link: row.link ?? '' };
}

export type MeetingError = ReturnType<typeof validateDraft>[number] | 'link';

/** "meet.google.com/abc" diterima; yang bukan alamat web tidak, karena dibuka anggota lain. */
export function normalizeLink(text: string): string | null | undefined {
  const link = text.trim();
  if (link === '') return null;
  const full = /^[a-z][a-z\d+.-]*:/i.test(link) ? link : `https://${link}`;
  if (full.length > 500 || !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(full)) return undefined;
  return URL.canParse(full) ? full : undefined;
}

export function validateMeeting(draft: MeetingDraft): MeetingError[] {
  return [
    ...validateDraft(draft.event),
    ...(normalizeLink(draft.link) === undefined ? (['link'] as const) : []),
  ];
}

export function meetingFields(draft: MeetingDraft, timeZone: string): MeetingFields {
  const fields = draftToFields(draft.event, timeZone);
  return {
    title: fields.title,
    timezone: timeZone,
    start_date: fields.start_date,
    start_time: draft.event.startTime,
    duration_minutes: fields.duration_minutes,
    rrule: fields.rrule,
    until_date: fields.until_date,
    location: fields.location,
    link: normalizeLink(draft.link) ?? null,
  };
}
