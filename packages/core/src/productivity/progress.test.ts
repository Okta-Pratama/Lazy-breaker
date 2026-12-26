import { describe, expect, it } from 'vitest';
import { dailyTotals, type AggregateSession } from './aggregate';
import { focusHours, focusPeriod, focusRating, heatmap } from './progress';

const WIB = { timeZone: 'Asia/Jakarta', dayStart: '04:00:00' };
const NGODING = 'a0000000-0000-4000-8000-000000000001';
const LAINNYA = 'a0000000-0000-4000-8000-000000000003';
const MAIN = 'a0000000-0000-4000-8000-000000000004';
const types = [
  { id: NGODING, is_productive: true, weight: 1, name: 'Ngoding' },
  { id: LAINNYA, is_productive: true, weight: 0.8, name: 'Lainnya' },
  { id: MAIN, is_productive: false, weight: 0, name: 'Main' },
];

/** Jam WIB → instan. */
const wib = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00+07:00`);

let n = 0;
function session(
  day: string,
  from: string,
  minutes: number,
  extra: Partial<AggregateSession> = {},
): AggregateSession {
  n += 1;
  const started = wib(day, from);
  return {
    id: `s${n}`,
    activity_type_id: NGODING,
    source: 'timer',
    started_at: started.toISOString(),
    ended_at: new Date(started.getTime() + minutes * 60_000).toISOString(),
    paused_seconds: 0,
    active_seconds: minutes * 60,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    note: null,
    focus_rating: null,
    deleted_at: null,
    ...extra,
  };
}

// Senin, 14 Desember 2026.
const MONDAY = '2026-12-14';

function period(sessions: AggregateSession[], until = wib(MONDAY, '10:00'), lastDay = MONDAY) {
  return focusPeriod({
    ...WIB,
    sessions,
    types,
    totals: dailyTotals(sessions, types, { ...WIB, now: until }),
    lastDay,
    until,
    targetMinutes: 60,
  });
}

describe('focusPeriod', () => {
  it('Senin pagi pun berisi tujuh hari, dan jumlah harinya sama dengan totalnya', () => {
    const week = period([
      session('2026-12-07', '09:00', 500), // Senin minggu lalu: di luar tujuh hari
      session('2026-12-08', '09:00', 60),
      session('2026-12-12', '09:00', 30),
      session('2026-12-12', '11:00', 40, { activity_type_id: LAINNYA }),
      session(MONDAY, '08:00', 25),
    ]);
    expect(week.days.map((d) => d.day)).toEqual([
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
    ]);
    expect(week.days.map((d) => d.minutes)).toEqual([60, 0, 0, 0, 70, 0, 25]);
    expect(week.minutes).toBe(155);
    // 30 + 40 × 80% = 62: dihitung terpisah, menit aslinya tidak berubah.
    expect(week.days[4]).toMatchObject({ minutes: 70, counted: 62, met: true });
    expect(week.metDays).toBe(2);
  });

  it('per jenis dari yang terbanyak; yang tidak dihitung ikut tertulis tetapi di luar total', () => {
    const week = period([
      session('2026-12-12', '09:00', 30),
      session('2026-12-13', '09:00', 40, { activity_type_id: LAINNYA }),
      session('2026-12-13', '13:00', 90, { activity_type_id: MAIN }),
    ]);
    expect(week.minutes).toBe(70);
    expect(week.byType).toEqual([
      { typeId: MAIN, minutes: 90 },
      { typeId: LAINNYA, minutes: 40 },
      { typeId: NGODING, minutes: 30 },
    ]);
  });

  it('dibandingkan dengan tujuh hari sebelumnya, hari terakhirnya sampai jam yang sama', () => {
    const now = wib(MONDAY, '10:00');
    const sessions = [
      session('2026-12-02', '09:00', 60),
      session('2026-12-07', '09:30', 60), // baru setengahnya pada pukul 10.00
      session('2026-12-07', '13:00', 120), // sesudah pukul 10.00: belum adil dibandingkan
      session(MONDAY, '08:00', 25),
    ];
    expect(period(sessions, now).before).toBe(90);
  });

  it('minggu yang sudah lewat dibandingkan penuh', () => {
    const sessions = [
      session('2026-12-06', '22:00', 60),
      session('2026-12-08', '09:00', 30),
      session(MONDAY, '08:00', 25),
    ];
    const lastWeek = period(sessions, wib(MONDAY, '04:00'), '2026-12-13');
    expect(lastWeek).toMatchObject({ minutes: 30, before: 60 });
  });

  it('belum ada catatan sebelumnya: tidak dibandingkan', () => {
    expect(period([session(MONDAY, '08:00', 25)]).before).toBeNull();
    expect(period([]).before).toBeNull();
    // Ada, tetapi tujuh hari sebelumnya kosong.
    expect(period([session('2026-11-02', '08:00', 25)]).before).toBe(0);
  });
});

describe('heatmap', () => {
  it('kolom per minggu Senin–Minggu, hari mendatang null, gelapnya menurut target', () => {
    const totals = dailyTotals(
      [
        session('2026-12-07', '09:00', 30),
        session('2026-12-08', '09:00', 200),
        session('2026-12-09', '09:00', 60),
        session('2026-12-10', '09:00', 100),
      ],
      types,
      WIB,
    );
    const weeks = heatmap(totals, '2026-12-11', 100);
    expect(weeks).toHaveLength(12);
    expect(weeks[0]?.[0]?.day).toBe('2026-09-21');
    const last = weeks[11];
    expect(last?.map((c) => c?.level ?? null)).toEqual([1, 4, 2, 3, 0, null, null]);
    expect(last?.[0]).toMatchObject({ day: '2026-12-07', minutes: 30, counted: 30, met: false });
    expect(last?.[3]?.met).toBe(true);
  });
});

describe('focusHours', () => {
  it('rata-rata sehari sejak catatan pertama, dan jam yang terbanyak', () => {
    const hours = focusHours(
      [
        session('2026-12-11', '08:00', 60),
        session('2026-12-12', '08:00', 20),
        session('2026-12-12', '20:30', 60),
      ],
      types,
      WIB,
      MONDAY,
    );
    // Empat hari: Jumat sampai Senin.
    expect(hours.seconds[8]).toBe((80 * 60) / 4);
    expect(hours.seconds[20]).toBe((30 * 60) / 4);
    expect(hours.peak).toBe(8);
  });

  it('hanya 28 hari terakhir; kosong bila tidak ada', () => {
    const old = session('2026-11-10', '08:00', 60);
    expect(focusHours([old], types, WIB, MONDAY).peak).toBeNull();
    const kept = focusHours([old, session('2026-11-20', '10:00', 28)], types, WIB, MONDAY);
    expect(kept.seconds[8]).toBe(0);
    expect(kept.seconds[10]).toBe((28 * 60) / 25);
  });
});

describe('focusRating', () => {
  it('rata-rata satu angka di belakang koma dari sesi yang dinilai', () => {
    const rated = (rating: number | null) => session(MONDAY, '08:00', 10, { focus_rating: rating });
    expect(focusRating([rated(4), rated(5), rated(null), rated(4)])).toEqual({
      average: 4.3,
      count: 3,
    });
    expect(focusRating([rated(null)])).toBeNull();
  });
});
