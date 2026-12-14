import { describe, expect, it } from 'vitest';
import { reportRange, teamReport, type ReportSession } from './report';

const TZ = 'Asia/Jakarta'; // UTC+7

function session(over: Partial<ReportSession>): ReportSession {
  return {
    id: crypto.randomUUID(),
    user_id: 'a',
    card_id: 'k1',
    started_at: '2026-12-10T01:00:00.000Z', // 08:00 WIB
    ended_at: '2026-12-10T02:00:00.000Z',
    paused_seconds: 0,
    active_seconds: null,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    deleted_at: null,
    ...over,
  };
}

describe('reportRange', () => {
  const now = new Date('2026-12-10T05:00:00.000Z'); // Kamis 10 Des WIB
  it('hari ini, minggu ini (Senin), bulan ini', () => {
    expect(reportRange('today', now, TZ)).toEqual({ from: '2026-12-10', to: '2026-12-10' });
    expect(reportRange('week', now, TZ)).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(reportRange('month', now, TZ)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
  it('akhir bulan Februari kabisat', () => {
    expect(reportRange('month', new Date('2028-02-10T00:00:00Z'), TZ)).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
  });
});

describe('teamReport', () => {
  const range = { from: '2026-12-10', to: '2026-12-10' };
  const now = new Date('2026-12-10T10:00:00.000Z');

  it('per anggota: aktif, idle dibuang, idle dihitung, jumlah sesi', () => {
    const rows = teamReport(
      [
        session({ user_id: 'a', idle_seconds: 600, idle_kept_seconds: 0 }),
        session({ user_id: 'a', idle_seconds: 300, idle_kept_seconds: 300 }),
        session({ user_id: 'b', paused_seconds: 1800 }),
      ],
      { range, timeZone: TZ, now, groupBy: 'member' },
    );
    expect(rows.groups).toEqual([
      {
        key: 'a',
        activeSeconds: 3000 + 3600,
        idleDiscardedSeconds: 600,
        idleKeptSeconds: 300,
        sessions: 2,
      },
      { key: 'b', activeSeconds: 1800, idleDiscardedSeconds: 0, idleKeptSeconds: 0, sessions: 1 },
    ]);
    expect(rows.total).toEqual({
      activeSeconds: 8400,
      idleDiscardedSeconds: 600,
      idleKeptSeconds: 300,
      sessions: 3,
    });
  });

  it('memakai active_seconds tersimpan untuk sesi selesai, menghitung sesi berjalan sampai now', () => {
    const rows = teamReport(
      [
        session({ active_seconds: 1234 }),
        session({ id: 'run', started_at: '2026-12-10T09:30:00.000Z', ended_at: null }),
      ],
      { range, timeZone: TZ, now, groupBy: 'member' },
    );
    expect(rows.total.activeSeconds).toBe(1234 + 1800);
  });

  it('per hari mengikuti hari lokal saat mulai; di luar rentang & terhapus diabaikan', () => {
    const rows = teamReport(
      [
        session({ started_at: '2026-12-09T17:30:00.000Z', ended_at: '2026-12-09T18:00:00.000Z' }), // 00:30 WIB 10 Des
        session({ started_at: '2026-12-09T16:30:00.000Z', ended_at: '2026-12-09T17:00:00.000Z' }), // 23:30 WIB 9 Des
        session({ deleted_at: '2026-12-10T03:00:00.000Z' }),
      ],
      { range: { from: '2026-12-09', to: '2026-12-10' }, timeZone: TZ, now, groupBy: 'day' },
    );
    expect(rows.groups.map((g) => [g.key, g.activeSeconds])).toEqual([
      ['2026-12-09', 1800],
      ['2026-12-10', 1800],
    ]);
  });

  it('per kartu: sesi tanpa kartu dikelompokkan sebagai kunci kosong; urut waktu aktif terbanyak', () => {
    const rows = teamReport(
      [
        session({ card_id: 'k1', active_seconds: 100 }),
        session({ card_id: 'k2', active_seconds: 500 }),
        session({ card_id: null, active_seconds: 50 }),
      ],
      { range, timeZone: TZ, now, groupBy: 'card' },
    );
    expect(rows.groups.map((g) => g.key)).toEqual(['k2', 'k1', '']);
  });

  it('filter anggota (Editor hanya melihat miliknya)', () => {
    const rows = teamReport([session({ user_id: 'a' }), session({ user_id: 'b' })], {
      range,
      timeZone: TZ,
      now,
      groupBy: 'member',
      onlyUserId: 'b',
    });
    expect(rows.groups.map((g) => g.key)).toEqual(['b']);
  });
});
