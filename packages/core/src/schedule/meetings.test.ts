import { describe, expect, it } from 'vitest';
import type { RowOf } from '../schemas';
import { scheduleScoreParts } from '../productivity';
import { detectConflicts } from './conflicts';
import { expandMeetings, meetingAlarmTimes, type MeetingEntry } from './meetings';
import { planNotifications } from './notifications';
import { expandOccurrences } from './occurrences';
import { at, makeEvent, USER, wib } from './test-helpers';

const ID = '00000000-0000-4000-8000-0000000000aa';
const SPACE = '00000000-0000-4000-8000-0000000000bb';

function entry(
  meeting: Partial<RowOf<'space_meetings'>> = {},
  answer: MeetingEntry['answer'] = null,
): MeetingEntry {
  return {
    spaceName: 'Tim Alfa',
    answer,
    meeting: {
      id: ID,
      user_id: USER,
      space_id: SPACE,
      created_at: '2026-11-01T00:00:00Z',
      updated_at: '2026-11-01T00:00:00Z',
      deleted_at: null,
      title: 'Rapat pekanan',
      timezone: 'Asia/Jakarta',
      start_date: '2026-12-07',
      start_time: '09:00:00',
      duration_minutes: 60,
      rrule: null,
      until_date: null,
      location: null,
      link: 'https://meet.example.com/abc',
      ...meeting,
    },
  };
}
const WEEK = { start: wib('2026-12-07'), end: wib('2026-12-14') };
const DAILY = { rrule: 'FREQ=DAILY;INTERVAL=1' };

describe('expandMeetings', () => {
  it('menjadi kejadian tanpa eventId, dengan ruang dan jawabanku', () => {
    const [o] = expandMeetings([entry()], WEEK);
    expect(o).toMatchObject({
      key: `meeting:${ID}:2026-12-07`,
      title: 'Rapat pekanan',
      category: 'rapat',
      guardMode: 'none',
      start: wib('2026-12-07', '09:00'),
      meeting: { id: ID, spaceId: SPACE, spaceName: 'Tim Alfa', answer: null },
    });
    expect(o).not.toHaveProperty('eventId');
  });

  it('jamnya mengikuti zona pembuat; yang dihapus tidak ikut', () => {
    const [wita] = expandMeetings([entry({ timezone: 'Asia/Makassar' })], WEEK);
    expect(wita?.start).toEqual(wib('2026-12-07', '08:00'));
    expect(expandMeetings([entry({ deleted_at: '2026-12-01T00:00:00Z' })], WEEK)).toEqual([]);
  });

  it('pengingat 10 menit sebelumnya, tanpa tombol check-in', () => {
    const plan = planNotifications(expandMeetings([entry()], WEEK), {
      now: WEEK.start,
      horizonDays: 7,
    });
    expect(plan).toHaveLength(1);
    expect(at(plan, 0)).toMatchObject({ offsetMinutes: 10, actions: [] });
  });

  it('rapat berulang yang bentrok jadi satu bentrok, lebih berat setelah dijawab "Datang"', () => {
    const event = makeEvent({ kind: 'routine', start_time: '09:30', priority: 3, ...DAILY });
    const mine = expandOccurrences([event], [], WEEK);
    const conflicts = (answer: MeetingEntry['answer']) =>
      detectConflicts([...mine, ...expandMeetings([entry(DAILY, answer)], WEEK)]);
    expect(conflicts('yes')).toHaveLength(1);
    expect(at(conflicts('yes'), 0)).toMatchObject({ severity: 'hard' });
    expect(at(conflicts('yes'), 0).dates).toHaveLength(7);
    expect(at(conflicts(null), 0).severity).toBe('warning');
  });

  it('tidak menurunkan skor harian, karena rapat tidak di-check-in', () => {
    const parts = scheduleScoreParts({
      occurrences: expandMeetings([entry({}, 'yes')], WEEK),
      checkins: new Map(),
      now: WEEK.end,
      prayerCheckins: true,
    });
    expect(parts.mandatoryEvents).toBeNull();
  });
});

describe('meetingAlarmTimes', () => {
  const now = wib('2026-12-07', '08:55');

  it('hanya rapat yang kupilih, sekian menit sebelum mulai, yang belum lewat', () => {
    const occurrences = expandMeetings([entry(DAILY)], WEEK);
    const times = meetingAlarmTimes(occurrences, { [ID]: 10 }, now, 2).get(ID)?.times;
    expect(times).toEqual([wib('2026-12-08', '08:50'), wib('2026-12-09', '08:50')]);
    expect(meetingAlarmTimes(occurrences, {}, now, 2).size).toBe(0);
  });

  it('0 berarti tepat saat mulai; yang dijawab "Tidak" tidak berbunyi', () => {
    const times = (answer: MeetingEntry['answer']) =>
      meetingAlarmTimes(expandMeetings([entry({}, answer)], WEEK), { [ID]: 0 }, now, 7).get(ID);
    expect(times('yes')?.times).toEqual([wib('2026-12-07', '09:00')]);
    expect(times('no')).toBeUndefined();
  });
});
