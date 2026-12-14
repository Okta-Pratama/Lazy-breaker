import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../schedule';
import { scheduleScoreParts, weekSeries } from './day-score';
import type { DayTotal } from './aggregate';

const NOW = new Date('2026-12-09T05:00:00Z'); // 12:00 WIB

function occ(partial: Partial<Occurrence> & Pick<Occurrence, 'key' | 'start' | 'end'>): Occurrence {
  return {
    kind: 'routine',
    title: 'X',
    date: '2026-12-09',
    priority: 3,
    guardMode: 'none',
    category: 'kuliah',
    reminderOffsets: [],
    ...partial,
  };
}

const at = (iso: string) => new Date(iso);

describe('scheduleScoreParts', () => {
  const kuliah = occ({
    key: 'e1:2026-12-09',
    start: at('2026-12-09T01:00:00Z'),
    end: at('2026-12-09T03:00:00Z'),
  });
  const rapat = occ({
    key: 'e2:2026-12-09',
    start: at('2026-12-09T03:00:00Z'),
    end: at('2026-12-09T04:00:00Z'),
  });
  const sore = occ({
    key: 'e3:2026-12-09',
    start: at('2026-12-09T08:00:00Z'),
    end: at('2026-12-09T09:00:00Z'),
  });
  const santai = occ({
    key: 'e4:2026-12-09',
    priority: 1,
    start: at('2026-12-09T00:00:00Z'),
    end: at('2026-12-09T00:30:00Z'),
  });
  const tidur = occ({
    key: 'e5:2026-12-09',
    kind: 'sleep',
    start: at('2026-12-08T15:00:00Z'),
    end: at('2026-12-08T22:00:00Z'),
  });

  it('event wajib: hanya yang sudah selesai atau sudah check-in; telat = setengah', () => {
    const checkins = new Map([
      ['e1:2026-12-09', { status: 'done' as const }],
      ['e2:2026-12-09', { status: 'late' as const }],
    ]);
    const parts = scheduleScoreParts({
      occurrences: [kuliah, rapat, sore, santai, tidur],
      checkins,
      now: NOW,
      prayerCheckins: true,
    });
    expect(parts.mandatoryEvents).toEqual({ done: 1, late: 1, total: 2 });
  });

  it('event wajib yang belum lewat tapi sudah check-in ikut dihitung; tanpa event wajib → null', () => {
    const early = scheduleScoreParts({
      occurrences: [sore],
      checkins: new Map([['e3:2026-12-09', { status: 'done' as const }]]),
      now: NOW,
      prayerCheckins: true,
    });
    expect(early.mandatoryEvents).toEqual({ done: 1, late: 0, total: 1 });
    expect(
      scheduleScoreParts({
        occurrences: [santai, sore],
        checkins: new Map(),
        now: NOW,
        prayerCheckins: true,
      }).mandatoryEvents,
    ).toBeNull();
  });

  it('sholat: dibagi jumlah sholat yang waktunya sudah lewat; mati bila check-in sholat dimatikan', () => {
    const subuh = occ({
      key: 'prayer:subuh:2026-12-09',
      kind: 'prayer',
      prayer: 'subuh',
      start: at('2026-12-08T21:30:00Z'),
      end: at('2026-12-08T21:45:00Z'),
      window: { start: at('2026-12-08T21:30:00Z'), end: at('2026-12-08T22:50:00Z') },
    });
    const dzuhur = occ({
      key: 'prayer:dzuhur:2026-12-09',
      kind: 'prayer',
      prayer: 'dzuhur',
      start: at('2026-12-09T04:50:00Z'),
      end: at('2026-12-09T05:05:00Z'),
      window: { start: at('2026-12-09T04:50:00Z'), end: at('2026-12-09T08:10:00Z') },
    });
    const ashar = occ({
      key: 'prayer:ashar:2026-12-09',
      kind: 'prayer',
      prayer: 'ashar',
      start: at('2026-12-09T08:10:00Z'),
      end: at('2026-12-09T08:25:00Z'),
      window: { start: at('2026-12-09T08:10:00Z'), end: at('2026-12-09T11:00:00Z') },
    });
    const checkins = new Map([
      ['prayer:subuh:2026-12-09', { status: 'late' as const }],
      ['prayer:dzuhur:2026-12-09', { status: 'done' as const }],
    ]);
    const on = scheduleScoreParts({
      occurrences: [subuh, dzuhur, ashar],
      checkins,
      now: NOW,
      prayerCheckins: true,
    });
    // Subuh lewat (telat), dzuhur belum lewat tapi sudah check-in, ashar belum.
    expect(on.prayers).toEqual({ done: 1, late: 1, total: 2 });
    const off = scheduleScoreParts({
      occurrences: [subuh, dzuhur],
      checkins,
      now: NOW,
      prayerCheckins: false,
    });
    expect(off.prayers).toBeNull();
    expect(
      scheduleScoreParts({
        occurrences: [ashar],
        checkins: new Map(),
        now: NOW,
        prayerCheckins: true,
      }).prayers,
    ).toBeNull();
  });
});

describe('weekSeries', () => {
  const total = (day: string, byType: Record<string, number>, weighted: number): DayTotal => ({
    day: day,
    seconds: weighted,
    weightedSeconds: weighted,
    manualSeconds: 0,
    manualWeightedSeconds: 0,
    elapsedSeconds: weighted,
    sessions: 1,
    byType,
  });

  it('tujuh hari Senin–Minggu, menit per jenis dibulatkan, hari kosong bernilai nol', () => {
    const totals = new Map([
      ['2026-12-07', total('2026-12-07', { a: 3600, b: 1800 }, 5400)],
      ['2026-12-09', total('2026-12-09', { a: 90 }, 90)],
      ['2026-12-14', total('2026-12-14', { a: 600 }, 600)],
    ]);
    const week = weekSeries(totals, '2026-12-09', 60);
    expect(week.days.map((d) => d.day)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(week.days[0]).toMatchObject({ byType: { a: 60, b: 30 }, minutes: 90, met: true });
    expect(week.days[1]).toMatchObject({ byType: {}, minutes: 0, met: false });
    expect(week.days[2]).toMatchObject({ byType: { a: 2 }, minutes: 2, met: false });
    expect(week.metDays).toBe(1);
  });
});
