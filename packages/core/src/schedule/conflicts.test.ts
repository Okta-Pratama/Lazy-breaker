import { describe, expect, it } from 'vitest';
import { scheduleSettingsSchema } from '../schemas';
import {
  conflictSeverity,
  detectConflicts,
  detectPrayerConflicts,
  groupPrayerConflicts,
  sleepDebtMinutes,
  sleepWarnings,
  splitConflicts,
  suggestSlot,
} from './conflicts';
import { expandOccurrences, type Occurrence } from './occurrences';
import { computePrayerOccurrences } from './prayer';
import { at, defined, makeEvent, wib } from './test-helpers';

const DEC = { start: wib('2026-12-01'), end: wib('2027-02-01') };

function occ(overrides: Parameters<typeof makeEvent>[0] = {}): Occurrence[] {
  return expandOccurrences([makeEvent(overrides)], [], DEC);
}

describe('conflictSeverity', () => {
  it('mengikuti tabel 03 §5', () => {
    const [w] = occ({ priority: 3 });
    const [p] = occ({ priority: 2 });
    const [f] = occ({ priority: 1 });
    const [s] = occ({ kind: 'sleep', priority: 3 });
    expect(conflictSeverity(defined(w), defined(w))).toBe('hard');
    expect(conflictSeverity(defined(w), defined(f))).toBe('warning');
    expect(conflictSeverity(defined(p), defined(w))).toBe('warning');
    expect(conflictSeverity(defined(f), defined(f))).toBe('info');
    expect(conflictSeverity(defined(p), defined(f))).toBe('info');
    expect(conflictSeverity(defined(w), defined(s))).toBe('sleep');
  });
});

describe('detectConflicts', () => {
  it('event yang hanya bersentuhan bukan bentrok', () => {
    const a = occ({ start_time: '08:00', duration_minutes: 60 });
    const b = occ({ start_time: '09:00', duration_minutes: 60 });
    expect(detectConflicts([...a, ...b])).toEqual([]);
  });

  it('dikelompokkan per pasangan event dengan semua tanggal bentroknya', () => {
    // Olahraga tiap 3 minggu Sabtu 07:00 vs Rapat tiap Sabtu 07:30.
    const olahraga = makeEvent({
      title: 'Olahraga',
      kind: 'recurring',
      start_date: '2026-12-12',
      start_time: '07:00',
      rrule: 'FREQ=WEEKLY;INTERVAL=3;BYDAY=SA',
      priority: 2,
    });
    const rapat = makeEvent({
      title: 'Rapat',
      kind: 'recurring',
      start_date: '2026-12-05',
      start_time: '07:30',
      rrule: 'FREQ=WEEKLY;BYDAY=SA',
      priority: 3,
    });
    const conflicts = detectConflicts(expandOccurrences([olahraga, rapat], [], DEC));
    expect(conflicts).toHaveLength(1);
    const [c] = conflicts;
    expect(defined(c).severity).toBe('warning');
    expect(defined(c).dates).toEqual(['2026-12-12', '2027-01-02', '2027-01-23']);
    expect(defined(c).overlapMinutes).toBe(90);
    expect([defined(c).a.eventId, defined(c).b.eventId].sort()).toEqual(
      [olahraga.id, rapat.id].sort(),
    );
  });

  it('urut dari yang paling parah; sholat diabaikan (punya aturan celah sendiri)', () => {
    const items = [
      ...occ({ start_time: '10:00', priority: 1 }),
      ...occ({ start_time: '10:15', priority: 1 }),
      ...occ({ start_time: '13:00', priority: 3 }),
      ...occ({ start_time: '13:30', priority: 3 }),
    ];
    const prayers = computePrayerOccurrences(
      { start: wib('2026-12-07'), end: wib('2026-12-08') },
      { latitude: -6.1754, longitude: 106.8272 },
      scheduleSettingsSchema.parse({}).prayer,
      'Asia/Jakarta',
    );
    const result = detectConflicts([...items, ...prayers]);
    expect(result.map((c) => c.severity)).toEqual(['hard', 'info']);
  });

  it('bentrok dengan tidur dihitung sebagai menit tidur yang berkurang', () => {
    const sleep = occ({ kind: 'sleep', start_time: '22:30', duration_minutes: 420 });
    const late = occ({ start_time: '21:30', duration_minutes: 90 });
    const [c] = detectConflicts([...sleep, ...late]);
    expect(c).toMatchObject({ severity: 'sleep', overlapMinutes: 30 });
  });

  it('ignoreKinds melewati jenis tertentu', () => {
    const a = occ({ kind: 'step', start_time: '08:00' });
    const b = occ({ start_time: '08:30' });
    expect(detectConflicts([...a, ...b], { ignoreKinds: ['step'] })).toEqual([]);
  });
});

describe('detectPrayerConflicts', () => {
  it('sholat tanpa celah ≥ durasi dilaporkan, yang punya celah tidak', () => {
    const range = { start: wib('2026-12-07'), end: wib('2026-12-08') };
    const prayers = computePrayerOccurrences(
      range,
      { latitude: -6.1754, longitude: 106.8272 },
      scheduleSettingsSchema.parse({}).prayer,
      'Asia/Jakarta',
    );
    const busy = expandOccurrences(
      [makeEvent({ start_time: '11:00', duration_minutes: 300, priority: 3 })],
      [],
      range,
    );
    const result = detectPrayerConflicts(prayers, busy);
    expect(result.map((r) => r.prayer.prayer)).toEqual(['dzuhur']);
    expect(at(result, 0).blockers.map((b) => b.eventId)).toEqual([at(busy, 0).eventId]);
  });
});

describe('groupPrayerConflicts', () => {
  it('jadwal harian jadi satu grup per sholat; yang hanya tertutup tidur ditandai dan di akhir', () => {
    const range = { start: wib('2026-12-07'), end: wib('2026-12-10') };
    const prayers = computePrayerOccurrences(
      range,
      { latitude: -6.1754, longitude: 106.8272 },
      scheduleSettingsSchema.parse({}).prayer,
      'Asia/Jakarta',
    );
    const busy = expandOccurrences(
      [
        makeEvent({
          title: 'Tidur',
          kind: 'sleep',
          start_time: '22:30',
          duration_minutes: 420,
          rrule: 'FREQ=DAILY',
        }),
        makeEvent({
          title: 'Kerja',
          start_time: '11:00',
          duration_minutes: 300,
          rrule: 'FREQ=DAILY',
        }),
      ],
      [],
      range,
    );
    const groups = groupPrayerConflicts(detectPrayerConflicts(prayers, busy));
    expect(groups.map((g) => [g.prayer.prayer, g.blockers, g.sleepOnly])).toEqual([
      ['dzuhur', ['Kerja'], false],
      ['subuh', ['Tidur'], true],
    ]);
    expect(at(groups, 0).dates).toHaveLength(3);
  });
});

describe('splitConflicts', () => {
  const daily = { start_date: '2026-12-01', rrule: 'FREQ=DAILY' } as const;
  const LIMIT = wib('2026-12-04', '04:00');

  it('pasangan rutin disebut sekali, hanya dengan tanggal dan menit sebelum batas', () => {
    const kerja = occ({ ...daily, title: 'Kerja', start_time: '13:00', duration_minutes: 60 });
    const rapat = occ({ ...daily, title: 'Rapat', start_time: '13:30', duration_minutes: 60 });
    const pairs = detectConflicts([...kerja, ...rapat]);
    expect(pairs[0]?.dates.length).toBeGreaterThan(30);

    const { near, later } = splitConflicts({ pairs, prayers: [] }, LIMIT);
    expect(near.pairs).toEqual([
      expect.objectContaining({
        dates: ['2026-12-01', '2026-12-02', '2026-12-03'],
        overlapMinutes: 90,
      }),
    ]);
    expect(later.pairs).toEqual([]);
  });

  it('bentrok yang baru muncul sesudah batas masuk ke `later`', () => {
    const a = occ({ kind: 'once', rrule: null, start_date: '2026-12-20', start_time: '08:00' });
    const b = occ({ kind: 'once', rrule: null, start_date: '2026-12-20', start_time: '08:30' });
    const { near, later } = splitConflicts(
      { pairs: detectConflicts([...a, ...b]), prayers: [] },
      LIMIT,
    );
    expect(near.pairs).toEqual([]);
    expect(later.pairs.map((c) => c.dates)).toEqual([['2026-12-20']]);
  });

  it('sholat dengan sebab yang sama tidak diulang di `later`', () => {
    const prayers = computePrayerOccurrences(
      DEC,
      { latitude: -6.1754, longitude: 106.8272 },
      scheduleSettingsSchema.parse({}).prayer,
      'Asia/Jakarta',
    );
    const lembur = occ({ ...daily, title: 'Lembur', start_time: '11:00', duration_minutes: 300 });
    const found = detectPrayerConflicts(prayers, lembur);
    const { near, later } = splitConflicts({ pairs: [], prayers: found }, LIMIT);
    expect(groupPrayerConflicts(near.prayers).map((g) => g.dates)).toEqual([
      ['2026-12-01', '2026-12-02', '2026-12-03'],
    ]);
    expect(later.prayers).toEqual([]);
  });
});

describe('suggestSlot', () => {
  const day = { start: wib('2026-12-07', '06:00'), end: wib('2026-12-07', '22:00') };

  it('slot kosong terdekat dengan durasi sama di hari yang sama', () => {
    const [target] = occ({ start_time: '10:00', duration_minutes: 60 });
    const busy = [
      ...occ({ start_time: '08:00', duration_minutes: 180 }),
      ...occ({ start_time: '11:30', duration_minutes: 30 }),
    ];
    const slot = suggestSlot(defined(target), busy, day);
    expect(slot).toEqual({ start: wib('2026-12-07', '12:00'), end: wib('2026-12-07', '13:00') });
  });

  it('memilih slot sebelum jika lebih dekat; null jika tidak ada', () => {
    const [target] = occ({ start_time: '10:00', duration_minutes: 60 });
    const busy = occ({ start_time: '09:30', duration_minutes: 600 });
    expect(suggestSlot(defined(target), busy, day)).toEqual({
      start: wib('2026-12-07', '08:30'),
      end: wib('2026-12-07', '09:30'),
    });
    expect(
      suggestSlot(defined(target), occ({ start_time: '06:00', duration_minutes: 960 }), day),
    ).toBeNull();
  });
});

describe('tidur sehat', () => {
  it('peringatan jika durasi tidur di bawah batas sehat', () => {
    const sleeps = [
      ...occ({ kind: 'sleep', start_time: '23:30', duration_minutes: 360 }),
      ...occ({ kind: 'sleep', start_time: '22:00', duration_minutes: 480 }),
    ];
    const warnings = sleepWarnings(sleeps, 420);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ shortByMinutes: 60 });
  });

  it('utang tidur = Σ kekurangan dari target untuk tidur yang di-check-in', () => {
    const sleeps = expandOccurrences(
      [
        makeEvent({
          kind: 'sleep',
          start_date: '2026-12-07',
          start_time: '23:00',
          duration_minutes: 420,
          rrule: 'FREQ=DAILY;COUNT=3',
        }),
      ],
      [],
      DEC,
    );
    const checkins = [
      {
        event_id: defined(at(sleeps, 0).eventId),
        occurrence_date: '2026-12-07',
        status: 'done' as const,
      },
      {
        event_id: defined(at(sleeps, 1).eventId),
        occurrence_date: '2026-12-08',
        status: 'missed' as const,
      },
    ];
    // 7 Des: 480 − 420 = 60; 8 Des: tidak tidur sesuai jadwal → 480; 9 Des tanpa check-in diabaikan.
    expect(sleepDebtMinutes(sleeps, checkins, 480)).toBe(540);
  });
});
