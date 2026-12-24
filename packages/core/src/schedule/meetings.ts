import type { MeetingAnswer, RowOf } from '../schemas';
import { expandOccurrences, type EventRow, type Occurrence, type Range } from './occurrences';

export interface MeetingEntry {
  meeting: RowOf<'space_meetings'>;
  spaceName: string;
  /** Jawabanku; `null` = belum menjawab. */
  answer: MeetingAnswer | null;
}

/** Kategori untuk "Senyap saat ada jadwal"; tidak bisa dipilih di formulir jadwal pribadi. */
export const MEETING_CATEGORY = 'rapat';
/** Notifikasi menyala dari awal untuk semua anggota; alarm keras dipilih sendiri-sendiri. */
const REMINDER_MINUTES = 10;
const MINUTE = 60_000;

/** Dibaca seperti jadwal biasa supaya jam lokal, pengulangan, dan zona waktunya satu aturan. */
function asEvent({ meeting, answer }: MeetingEntry): EventRow {
  return {
    id: meeting.id,
    user_id: meeting.user_id,
    created_at: meeting.created_at,
    updated_at: meeting.updated_at,
    deleted_at: meeting.deleted_at,
    kind: meeting.rrule ? 'recurring' : 'once',
    title: meeting.title,
    description: null,
    category: MEETING_CATEGORY,
    color: null,
    icon: null,
    timezone: meeting.timezone,
    start_date: meeting.start_date,
    start_time: meeting.start_time,
    duration_minutes: meeting.duration_minutes,
    all_day: false,
    rrule: meeting.rrule,
    until_date: meeting.until_date,
    anchor_event_id: null,
    anchor_offset_minutes: null,
    chain_order: null,
    // Yang sudah dijawab "Datang" adalah janji ke tim, jadi bentroknya diperingatkan lebih keras.
    priority: answer === 'yes' ? 3 : 2,
    guard_mode: 'none',
    reminder_offsets: [REMINDER_MINUTES],
    location: meeting.location,
    is_active: true,
  };
}

/** Kejadian rapat dalam `range`, urut menurut mulai. Yang dijawab "Tidak" tetap ikut; pemanggil yang menyaring. */
export function expandMeetings(entries: readonly MeetingEntry[], range: Range): Occurrence[] {
  const byId = new Map(entries.map((entry) => [entry.meeting.id, entry]));
  return expandOccurrences(entries.map(asEvent), [], range).flatMap(({ eventId, ...rest }) => {
    const entry = eventId ? byId.get(eventId) : undefined;
    if (!entry) return [];
    const { meeting, spaceName, answer } = entry;
    return [
      {
        ...rest,
        key: `meeting:${meeting.id}:${rest.date}`,
        meeting: {
          id: meeting.id,
          spaceId: meeting.space_id,
          spaceName,
          link: meeting.link,
          answer,
        },
      },
    ];
  });
}

/** Waktu bunyi alarm rapat per id rapat, di `(now, now + horizonDays]`. */
export function meetingAlarmTimes(
  occurrences: readonly Occurrence[],
  alarms: Readonly<Record<string, number>>,
  now: Date,
  horizonDays: number,
): Map<string, { title: string; times: Date[] }> {
  const until = now.getTime() + horizonDays * 24 * 60 * MINUTE;
  const result = new Map<string, { title: string; times: Date[] }>();
  for (const o of occurrences) {
    const lead = o.meeting ? alarms[o.meeting.id] : undefined;
    if (!o.meeting || lead === undefined || o.meeting.answer === 'no') continue;
    const at = o.start.getTime() - lead * MINUTE;
    if (at <= now.getTime() || at > until) continue;
    const found = result.get(o.meeting.id) ?? { title: o.title, times: [] };
    found.times.push(new Date(at));
    result.set(o.meeting.id, found);
  }
  return result;
}
