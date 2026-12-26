import { describe, expect, it } from 'vitest';
import { expandOccurrences } from './occurrences';
import { planRecurringDelete, planRecurringEdit } from './recurrence-edit';
import { at, makeEvent, wib } from './test-helpers';

const ids = () => {
  let n = 0;
  return () => `new-${++n}`;
};

const kuliah = makeEvent({
  kind: 'routine',
  title: 'Kuliah',
  start_date: '2026-12-07',
  rrule: 'FREQ=WEEKLY;BYDAY=MO,WE',
  until_date: '2027-01-31',
});
const mandi = makeEvent({
  kind: 'step',
  title: 'Mandi',
  start_time: null,
  duration_minutes: 15,
  anchor_event_id: kuliah.id,
  anchor_offset_minutes: -15,
  chain_order: 0,
});

describe('planRecurringEdit', () => {
  it('"ini dan berikutnya" dengan batas akhir yang dikosongkan: seri barunya tidak berakhir', () => {
    const plan = planRecurringEdit({
      event: kuliah,
      steps: [],
      date: '2026-12-16',
      scope: 'following',
      change: { until_date: null },
      newId: ids(),
    });
    expect(plan.creates[0]?.until_date).toBeNull();
  });

  it('"ini dan berikutnya" yang tidak lagi berulang: tinggal kejadian itu', () => {
    const plan = planRecurringEdit({
      event: kuliah,
      steps: [],
      date: '2026-12-16',
      scope: 'following',
      change: { kind: 'once', rrule: null, until_date: null, start_date: '2026-12-16' },
      newId: ids(),
    });
    expect(plan.updates).toEqual([{ id: kuliah.id, patch: { until_date: '2026-12-15' } }]);
    expect(plan.creates).toEqual([
      expect.objectContaining({ kind: 'once', rrule: null, start_date: '2026-12-16' }),
    ]);
  });

  it('"hanya kejadian ini" → pengecualian reschedule', () => {
    const plan = planRecurringEdit({
      event: kuliah,
      steps: [],
      date: '2026-12-09',
      scope: 'this',
      change: { start_time: '10:00', duration_minutes: 90 },
      newId: ids(),
    });
    expect(plan).toEqual({
      updates: [],
      creates: [],
      exception: {
        event_id: kuliah.id,
        occurrence_date: '2026-12-09',
        action: 'reschedule',
        new_start_time: '10:00',
        new_duration_minutes: 90,
      },
    });
  });

  it('"hanya kejadian ini" hanya untuk jam & durasi', () => {
    expect(() =>
      planRecurringEdit({
        event: kuliah,
        steps: [],
        date: '2026-12-09',
        scope: 'this',
        change: { title: 'X' },
        newId: ids(),
      }),
    ).toThrow(RangeError);
  });

  it('"semua kejadian" → update event', () => {
    const plan = planRecurringEdit({
      event: kuliah,
      steps: [],
      date: '2026-12-09',
      scope: 'all',
      change: { title: 'Kuliah Algo' },
      newId: ids(),
    });
    expect(plan).toEqual({
      updates: [{ id: kuliah.id, patch: { title: 'Kuliah Algo' } }],
      creates: [],
      exception: null,
    });
  });

  it('"ini dan berikutnya" → seri lama berhenti sehari sebelumnya, seri baru + salinan langkahnya', () => {
    const plan = planRecurringEdit({
      event: kuliah,
      steps: [mandi],
      date: '2026-12-16',
      scope: 'following',
      change: { start_time: '09:00' },
      newId: ids(),
    });
    expect(plan.updates).toEqual([{ id: kuliah.id, patch: { until_date: '2026-12-15' } }]);
    expect(plan.creates).toHaveLength(2);
    const [series, step] = plan.creates;
    expect(series).toMatchObject({
      id: 'new-1',
      start_date: '2026-12-16',
      start_time: '09:00',
      until_date: '2027-01-31',
      rrule: kuliah.rrule,
      title: 'Kuliah',
    });
    expect(step).toMatchObject({
      id: 'new-2',
      anchor_event_id: 'new-1',
      title: 'Mandi',
      anchor_offset_minutes: -15,
    });
    expect(series).not.toHaveProperty('created_at');

    // Hasil gabungan: kejadian sebelum 16 Des jam 08:00, sesudahnya 09:00, tanpa celah/duplikat.
    const after = [
      { ...kuliah, ...at(plan.updates, 0).patch },
      { ...kuliah, ...series },
    ];
    const occ = expandOccurrences(after, [], { start: wib('2026-12-07'), end: wib('2026-12-24') });
    expect(occ.map((o) => `${o.date} ${o.start.toISOString().slice(11, 16)}`)).toEqual([
      '2026-12-07 01:00',
      '2026-12-09 01:00',
      '2026-12-14 01:00',
      '2026-12-16 02:00',
      '2026-12-21 02:00',
      '2026-12-23 02:00',
    ]);
  });

  it('"ini dan berikutnya" di kejadian pertama sama dengan "semua"', () => {
    const plan = planRecurringEdit({
      event: kuliah,
      steps: [],
      date: '2026-12-07',
      scope: 'following',
      change: { start_time: '09:00' },
      newId: ids(),
    });
    expect(plan).toEqual({
      updates: [{ id: kuliah.id, patch: { start_time: '09:00' } }],
      creates: [],
      exception: null,
    });
  });

  it('COUNT dipindah: seri baru mendapat sisa hitungan', () => {
    const counted = makeEvent({
      kind: 'routine',
      start_date: '2026-12-07',
      rrule: 'FREQ=DAILY;COUNT=10',
    });
    const plan = planRecurringEdit({
      event: counted,
      steps: [],
      date: '2026-12-10',
      scope: 'following',
      change: {},
      newId: ids(),
    });
    expect(plan.creates[0]).toMatchObject({
      rrule: 'FREQ=DAILY;COUNT=7',
      start_date: '2026-12-10',
    });
  });
});

describe('planRecurringDelete', () => {
  it('ini saja → skip; berikutnya → until_date; semua → hapus', () => {
    expect(planRecurringDelete(kuliah, '2026-12-09', 'this')).toEqual({
      exception: {
        event_id: kuliah.id,
        occurrence_date: '2026-12-09',
        action: 'skip',
        new_start_time: null,
        new_duration_minutes: null,
      },
      updates: [],
      deleteIds: [],
    });
    expect(planRecurringDelete(kuliah, '2026-12-16', 'following')).toEqual({
      exception: null,
      updates: [{ id: kuliah.id, patch: { until_date: '2026-12-15' } }],
      deleteIds: [],
    });
    expect(planRecurringDelete(kuliah, '2026-12-07', 'following')).toEqual({
      exception: null,
      updates: [],
      deleteIds: [kuliah.id],
    });
    expect(planRecurringDelete(kuliah, '2026-12-09', 'all')).toEqual({
      exception: null,
      updates: [],
      deleteIds: [kuliah.id],
    });
  });
});
