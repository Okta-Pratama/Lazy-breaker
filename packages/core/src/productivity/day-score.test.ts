import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../schedule';
import { habitScoreParts, scheduleScoreParts } from './day-score';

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

describe('habitScoreParts', () => {
  const options = { timeZone: 'Asia/Jakarta', dayStart: '04:00' };
  const wib = (day: string, clock: string) => new Date(`${day}T${clock}:00+07:00`).toISOString();
  const log = (
    day: string,
    dismissedBy: 'challenge' | 'timeout' | 'cancelled',
    until = '05:02',
    snoozes = 0,
  ) => ({
    scheduled_for: wib(day, '05:00'),
    rang_at: wib(day, '05:00'),
    dismissed_at: wib(day, until),
    dismissed_by: dismissedBy,
    snooze_count: snoozes,
  });
  const quota = (day: string, delta: number, reason = 'base') => ({
    ledger_date: day,
    delta_minutes: delta,
    reason,
    deleted_at: null,
  });
  const used = (day: string, minutes: number) => ({
    device_id: 'hp',
    usage_date: day,
    foreground_seconds: minutes * 60,
  });
  const day = '2026-12-09';
  const none = { ...options, day, wakeLogs: [], ledger: [], usage: [] };

  it('tanpa alarm dan tanpa kunci, keduanya tidak ikut dihitung', () => {
    expect(habitScoreParts(none)).toEqual({ wakeOnTime: null, leisure: null });
  });

  it('bangun: tepat waktu bila alarm hari itu dimatikan tanpa ditunda', () => {
    const wake = (...wakeLogs: ReturnType<typeof log>[]) =>
      habitScoreParts({ ...none, wakeLogs }).wakeOnTime;
    expect(wake(log(day, 'challenge'))).toBe(true);
    expect(wake(log(day, 'challenge', '05:20'))).toBe(false);
    expect(wake(log(day, 'timeout'))).toBe(false);
    // Alarm yang dibatalkan dan alarm hari lain tidak membuat hari ini dihitung.
    expect(wake(log(day, 'cancelled'), log('2026-12-08', 'challenge'))).toBeNull();
  });

  it('Waktu Santai: dipakai dan jatahnya, hanya di hari yang jatahnya dihitung', () => {
    const ledger = [quota(day, 60), quota(day, 15, 'earned_productive'), quota('2026-12-08', 60)];
    const usage = [used(day, 40), used('2026-12-08', 90)];
    expect(habitScoreParts({ ...none, ledger, usage }).leisure).toEqual({
      usedMinutes: 40,
      grantedMinutes: 75,
    });
    // Hadiah dari saran mingguan saja bukan berarti kuncinya menyala.
    expect(
      habitScoreParts({ ...none, ledger: [quota(day, 10, 'coach_adjust')], usage }).leisure,
    ).toBeNull();
  });
});
