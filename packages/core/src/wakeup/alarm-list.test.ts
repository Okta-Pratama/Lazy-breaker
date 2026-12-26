import { describe, expect, it } from 'vitest';
import type { RowOf } from '../schemas';
import { expandMeetings, expandOccurrences, type Occurrence } from '../schedule';
import { makeEvent } from '../schedule/test-helpers';
import { listAlarms, nextAlarm, nextRing } from './alarm-list';
import { makeAlarm, USER } from './test-helpers';

const TZ = 'Asia/Jakarta';
// Senin 7 Des 2026, 21:00 WIB.
const NOW = new Date('2026-12-07T14:00:00Z');
const RANGE = { start: NOW, end: new Date('2026-12-30T00:00:00Z') };
const ctx = (occurrences: readonly Occurrence[] = []) => ({
  now: NOW,
  horizonDays: 21,
  timeZone: TZ,
  occurrences,
});

const lecture = makeEvent({
  title: 'Kuliah',
  start_date: '2026-12-08',
  start_time: '08:00',
  rrule: 'FREQ=DAILY',
});
const MEETING = '00000000-0000-4000-8000-0000000000aa';

function meetings(answer: 'yes' | 'no' | null = null): Occurrence[] {
  const meeting: RowOf<'space_meetings'> = {
    id: MEETING,
    user_id: USER,
    space_id: '00000000-0000-4000-8000-0000000000bb',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    deleted_at: null,
    title: 'Rapat pekanan',
    timezone: TZ,
    start_date: '2026-12-09',
    start_time: '09:00:00',
    duration_minutes: 60,
    rrule: null,
    until_date: null,
    location: null,
    link: null,
  };
  return expandMeetings([{ spaceName: 'Tim Alfa', answer, meeting }], RANGE);
}

describe('nextRing', () => {
  it('alarm yang mati tetap punya jam: kapan ia berbunyi bila dinyalakan', () => {
    const off = makeAlarm({ alarm_time: '05:00', repeat_days: [3], is_enabled: false });
    expect(nextRing(off, ctx())?.toISOString()).toBe('2026-12-08T22:00:00.000Z');
  });

  it('alarm sekali yang sudah lewat: di jam itu berikutnya', () => {
    const past = makeAlarm({ alarm_time: '20:00:00', once_date: '2026-12-07' });
    expect(nextRing(past, ctx())?.toISOString()).toBe('2026-12-08T13:00:00.000Z');
  });

  it('jadwalnya sudah tidak ada = tidak punya jam', () => {
    const linked = makeAlarm({
      time_mode: 'linked_event',
      linked_event_id: lecture.id,
      linked_anchor: 'start',
    });
    expect(nextRing(linked, ctx())).toBeNull();
  });
});

describe('listAlarms', () => {
  const early = makeAlarm({ label: 'Subuh', alarm_time: '04:30', repeat_days: [1, 2, 3] });
  const class_ = makeAlarm({
    label: 'Kuliah',
    time_mode: 'linked_event',
    linked_event_id: lecture.id,
    linked_anchor: 'start',
    offset_minutes: -10,
  });
  const past = makeAlarm({ label: 'Kereta', alarm_time: '06:15', once_date: '2026-12-05' });
  const off = makeAlarm({
    label: 'Libur',
    alarm_time: '09:30',
    repeat_days: [6],
    is_enabled: false,
  });
  const lost = makeAlarm({
    label: 'Hilang',
    time_mode: 'linked_event',
    linked_event_id: '00000000-0000-4000-8000-0000000000cc',
    linked_anchor: 'start',
  });
  const occurrences = [...expandOccurrences([lecture], [], RANGE), ...meetings()];

  it('urut menurut jam di hari itu, yang belum punya jam paling bawah', () => {
    const items = listAlarms([off, lost, class_, past, early], { [MEETING]: 15 }, ctx(occurrences));
    expect(items.map((i) => i.title)).toEqual([
      'Subuh',
      'Kereta',
      'Kuliah',
      'Rapat pekanan',
      'Libur',
      'Hilang',
    ]);
  });

  it('hanya yang benar-benar akan berbunyi yang tercatat menyala', () => {
    const items = listAlarms([off, past, early], {}, ctx());
    expect(items.map((i) => [i.title, i.on])).toEqual([
      ['Subuh', true],
      ['Kereta', false],
      ['Libur', false],
    ]);
  });

  it('alarm rapat ikut terdaftar dengan rapatnya, kecuali yang dijawab tidak datang', () => {
    const [row] = listAlarms([], { [MEETING]: 15 }, ctx(meetings()));
    expect(row).toMatchObject({
      id: MEETING,
      alarm: null,
      title: 'Rapat pekanan',
      lead: 15,
      on: true,
    });
    // 09:00 WIB kurang 15 menit.
    expect(row?.at?.toISOString()).toBe('2026-12-09T01:45:00.000Z');
    expect(listAlarms([], { [MEETING]: 15 }, ctx(meetings('no')))).toEqual([]);
    expect(listAlarms([], {}, ctx(meetings()))).toEqual([]);
  });

  it('berikutnya = yang paling cepat berbunyi, bukan yang jamnya paling pagi', () => {
    const tonight = makeAlarm({ label: 'Obat', alarm_time: '22:00', once_date: '2026-12-07' });
    const items = listAlarms([early, off, tonight, past], {}, ctx());
    expect(nextAlarm(items)?.title).toBe('Obat');
    expect(nextAlarm(listAlarms([off, past, lost], {}, ctx()))).toBeNull();
  });
});
