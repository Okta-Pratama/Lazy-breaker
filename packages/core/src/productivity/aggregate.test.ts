import { describe, expect, it } from 'vitest';
import {
  activeRatio,
  dailyTotals,
  goalProgress,
  heatmap,
  hourlyDistribution,
  productiveDay,
  sessionsToCsv,
  streak,
  weekStart,
  type AggregateSession,
} from './aggregate';

const WIB = { timeZone: 'Asia/Jakarta', dayStart: '04:00:00' };
const NGODING = 'a0000000-0000-4000-8000-000000000001';
const MEMBACA = 'a0000000-0000-4000-8000-000000000002';
const LAINNYA = 'a0000000-0000-4000-8000-000000000003';
const MAIN = 'a0000000-0000-4000-8000-000000000004';
const types = [
  { id: NGODING, is_productive: true, weight: 1, name: 'Ngoding' },
  { id: MEMBACA, is_productive: true, weight: 1.5, name: 'Membaca' },
  { id: LAINNYA, is_productive: true, weight: 0.8, name: 'Lainnya' },
  { id: MAIN, is_productive: false, weight: 0, name: 'Main' },
];

/** Jam WIB → ISO UTC. */
const wib = (day: string, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return new Date(
    Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h - 7, m),
  ).toISOString();
};

let n = 0;
function session(
  overrides: Partial<AggregateSession> & { day?: string; from?: string; minutes?: number },
): AggregateSession {
  n += 1;
  const { day = '2026-12-07', from = '08:00', minutes = 60, ...rest } = overrides;
  const started = wib(day, from);
  return {
    id: `s${n}`,
    activity_type_id: NGODING,
    source: 'timer',
    started_at: started,
    ended_at: new Date(Date.parse(started) + minutes * 60_000).toISOString(),
    paused_seconds: 0,
    active_seconds: minutes * 60,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    note: null,
    focus_rating: null,
    deleted_at: null,
    ...rest,
  };
}

describe('productiveDay (batas hari 04:00)', () => {
  it('02:00 masih hari kemarin, 04:00 sudah hari ini', () => {
    expect(productiveDay(wib('2026-12-07', '02:00'), WIB)).toBe('2026-12-06');
    expect(productiveDay(wib('2026-12-07', '04:00'), WIB)).toBe('2026-12-07');
  });
});

describe('weekStart', () => {
  it('minggu dimulai Senin', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07'); // Senin
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // Minggu
  });
});

describe('dailyTotals', () => {
  it('menjumlah per hari lokal, per jenis, berbobot; non-produktif tidak masuk total', () => {
    const totals = dailyTotals(
      [
        session({ minutes: 60 }),
        session({ activity_type_id: MEMBACA, from: '20:00', minutes: 40 }),
        session({ activity_type_id: MAIN, from: '21:00', minutes: 30 }),
        session({ day: '2026-12-08', from: '01:00', minutes: 20 }), // masih 7 Des
      ],
      types,
      WIB,
    );
    const day = totals.get('2026-12-07');
    expect(day).toMatchObject({
      day: '2026-12-07',
      seconds: (60 + 40 + 20) * 60,
      weightedSeconds: (60 + 40 * 1.5 + 20) * 60,
      sessions: 4,
      manualSeconds: 0,
      manualWeightedSeconds: 0,
    });
    expect(day?.byType).toEqual({ [NGODING]: 80 * 60, [MEMBACA]: 40 * 60, [MAIN]: 30 * 60 });
    expect(totals.size).toBe(1);
  });

  it('mengabaikan sesi terhapus & berjalan, kecuali `now` diberikan', () => {
    const running = session({ ended_at: null, active_seconds: null, from: '10:00' });
    const sessions = [session({ deleted_at: '2026-12-07T05:00:00Z' }), running];
    expect(dailyTotals(sessions, types, WIB).size).toBe(0);
    const live = dailyTotals(sessions, types, { ...WIB, now: wib('2026-12-07', '10:30') });
    expect(live.get('2026-12-07')?.seconds).toBe(1800);
  });

  it('active_seconds kosong dihitung dari durasi − jeda − idle', () => {
    const totals = dailyTotals(
      [
        session({
          active_seconds: null,
          paused_seconds: 600,
          idle_seconds: 300,
          idle_kept_seconds: 100,
        }),
      ],
      types,
      WIB,
    );
    expect(totals.get('2026-12-07')?.seconds).toBe(3600 - 600 - 200);
    expect(totals.get('2026-12-07')?.elapsedSeconds).toBe(3600);
  });

  it('menit manual dicatat terpisah, jenis tak dikenal diabaikan dari total', () => {
    const totals = dailyTotals(
      [session({ source: 'manual', minutes: 30 }), session({ activity_type_id: 'x', minutes: 10 })],
      types,
      WIB,
    );
    expect(totals.get('2026-12-07')).toMatchObject({
      seconds: 1800,
      manualSeconds: 1800,
      manualWeightedSeconds: 1800,
    });
  });
});

describe('goalProgress', () => {
  const totals = dailyTotals(
    [
      session({ day: '2026-12-07', minutes: 30, activity_type_id: MEMBACA }),
      session({ day: '2026-12-08', minutes: 45, activity_type_id: MEMBACA }),
      session({ day: '2026-12-08', minutes: 20 }),
      session({ day: '2026-12-06', minutes: 999, activity_type_id: MEMBACA }), // minggu lalu
    ],
    types,
    WIB,
  );
  const goals = [
    {
      id: 'g1',
      activity_type_id: MEMBACA,
      period: 'daily' as const,
      target_minutes: 30,
      is_active: true,
      deleted_at: null,
    },
    {
      id: 'g2',
      activity_type_id: MEMBACA,
      period: 'weekly' as const,
      target_minutes: 150,
      is_active: true,
      deleted_at: null,
    },
    {
      id: 'g3',
      activity_type_id: null,
      period: 'daily' as const,
      target_minutes: 60,
      is_active: true,
      deleted_at: null,
    },
    {
      id: 'g4',
      activity_type_id: NGODING,
      period: 'daily' as const,
      target_minutes: 60,
      is_active: false,
      deleted_at: null,
    },
  ];
  it('harian memakai hari ini, mingguan Senin–Minggu; goal nonaktif dilewati', () => {
    expect(goalProgress(goals, totals, '2026-12-08')).toEqual([
      {
        goalId: 'g1',
        activityTypeId: MEMBACA,
        period: 'daily',
        targetMinutes: 30,
        doneMinutes: 45,
        ratio: 1,
      },
      {
        goalId: 'g2',
        activityTypeId: MEMBACA,
        period: 'weekly',
        targetMinutes: 150,
        doneMinutes: 75,
        ratio: 0.5,
      },
      {
        goalId: 'g3',
        activityTypeId: null,
        period: 'daily',
        targetMinutes: 60,
        doneMinutes: 65,
        ratio: 1,
      },
    ]);
  });
});

describe('streak', () => {
  const day = (d: string, minutes: number) => session({ day: d, minutes });
  it('hari berturut target tercapai (menit berbobot); hari ini belum tercapai tidak memutus', () => {
    const totals = dailyTotals(
      [day('2026-12-03', 60), day('2026-12-05', 60), day('2026-12-06', 70), day('2026-12-07', 10)],
      types,
      WIB,
    );
    expect(streak(totals, '2026-12-07', 60)).toEqual({ current: 2, best: 2, todayMet: false });
  });
  it('hari ini tercapai ikut dihitung; rekor dari seluruh data', () => {
    const totals = dailyTotals(
      ['2026-11-01', '2026-11-02', '2026-11-03', '2026-12-06', '2026-12-07'].map((d) => day(d, 60)),
      types,
      WIB,
    );
    expect(streak(totals, '2026-12-07', 60)).toEqual({ current: 2, best: 3, todayMet: true });
  });
  it('target 0 → tidak ada streak', () => {
    expect(streak(new Map(), '2026-12-07', 0)).toEqual({ current: 0, best: 0, todayMet: false });
  });
});

describe('heatmap 12 minggu', () => {
  it('kolom per minggu Senin–Minggu, hari mendatang null, level relatif target', () => {
    const totals = dailyTotals(
      [session({ day: '2026-12-07', minutes: 30 }), session({ day: '2026-12-08', minutes: 200 })],
      types,
      WIB,
    );
    const weeks = heatmap(totals, '2026-12-09', 100, 12);
    expect(weeks).toHaveLength(12);
    expect(weeks[0]?.[0]?.day).toBe('2026-09-21');
    const last = weeks[11];
    expect(last?.map((c) => c?.level ?? null)).toEqual([1, 4, 0, null, null, null, null]);
    expect(last?.[0]).toEqual({ day: '2026-12-07', minutes: 30, level: 1 });
  });
  it('level 2 dan 3', () => {
    const totals = dailyTotals(
      [session({ day: '2026-12-07', minutes: 60 }), session({ day: '2026-12-08', minutes: 100 })],
      types,
      WIB,
    );
    expect(
      heatmap(totals, '2026-12-08', 100, 1)[0]
        ?.slice(0, 2)
        .map((c) => c?.level),
    ).toEqual([2, 3]);
  });
});

describe('hourlyDistribution', () => {
  it('membagi detik aktif ke jam lokal secara proporsional', () => {
    const bins = hourlyDistribution(
      [
        session({ from: '08:30', minutes: 60 }),
        session({ from: '22:00', minutes: 60, active_seconds: 1800 }), // setengah aktif
        session({ activity_type_id: MAIN, from: '10:00', minutes: 60 }),
      ],
      types,
      WIB,
    );
    expect(bins).toHaveLength(24);
    expect(bins[8]).toBe(1800);
    expect(bins[9]).toBe(1800);
    expect(bins[22]).toBe(1800);
    expect(bins[10]).toBe(0);
    expect(bins.reduce((a, b) => a + b, 0)).toBe(5400);
  });
  it('zona setengah jam (India) tetap memotong di jam lokal', () => {
    const bins = hourlyDistribution(
      [
        session({
          started_at: '2026-12-07T03:00:00Z',
          ended_at: '2026-12-07T04:00:00Z',
          active_seconds: 3600,
        }),
      ],
      types,
      { timeZone: 'Asia/Kolkata', dayStart: '04:00' },
    );
    expect(bins[8]).toBe(1800);
    expect(bins[9]).toBe(1800);
  });
});

describe('activeRatio', () => {
  it('detik aktif ÷ durasi total, null bila tidak ada data', () => {
    const totals = dailyTotals(
      [session({ active_seconds: 1800 }), session({ active_seconds: 3600 })],
      types,
      WIB,
    );
    expect(activeRatio([...totals.values()])).toBe(0.75);
    expect(activeRatio([])).toBeNull();
  });
});

describe('sessionsToCsv', () => {
  it('kolom terlokalisasi, jam lokal, aman dari injeksi formula', () => {
    const csv = sessionsToCsv(
      [
        session({
          from: '08:00',
          minutes: 90,
          paused_seconds: 300,
          active_seconds: 5100,
          note: 'a,"b"',
          focus_rating: 4,
        }),
        session({
          from: '09:00',
          minutes: 10,
          note: '=HYPERLINK("x")',
          activity_type_id: 'hilang',
        }),
      ],
      types,
      WIB,
      [
        'Tanggal',
        'Mulai',
        'Selesai',
        'Jenis',
        'Sumber',
        'Menit aktif',
        'Menit jeda',
        'Catatan',
        'Fokus',
      ],
    );
    expect(csv.split('\r\n')).toEqual([
      'Tanggal,Mulai,Selesai,Jenis,Sumber,Menit aktif,Menit jeda,Catatan,Fokus',
      '2026-12-07,08:00,09:30,Ngoding,timer,85,5,"a,""b""",4',
      `2026-12-07,09:00,09:10,,timer,10,0,"'=HYPERLINK(""x"")",`,
    ]);
  });
});
