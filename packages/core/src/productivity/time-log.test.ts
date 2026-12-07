import { describe, expect, it } from 'vitest';
import {
  editSessionPatch,
  groupTimeLog,
  secondsByCard,
  sessionSeconds,
  type LogSession,
} from './time-log';

const JKT = { timeZone: 'Asia/Jakarta', dayStart: '04:00' };
/** Jam lokal Jakarta (UTC+7) → ISO UTC. */
const at = (day: string, hhmm: string) =>
  new Date(Date.parse(`${day}T${hhmm}:00+07:00`)).toISOString();

let seq = 0;
function session(over: Partial<LogSession> = {}): LogSession {
  seq += 1;
  return {
    id: `s${seq}`,
    activity_type_id: 'code',
    card_id: null,
    source: 'timer',
    started_at: at('2026-12-07', '09:00'),
    ended_at: at('2026-12-07', '10:00'),
    paused_seconds: 0,
    active_seconds: 3600,
    idle_seconds: 0,
    idle_kept_seconds: 0,
    note: null,
    deleted_at: null,
    ...over,
  };
}

describe('sessionSeconds', () => {
  it('sesi selesai memakai active_seconds tersimpan', () => {
    const now = new Date(at('2026-12-07', '23:00'));
    expect(sessionSeconds(session({ active_seconds: 1234 }), now)).toBe(1234);
    expect(sessionSeconds(session({ active_seconds: null, paused_seconds: 600 }), now)).toBe(3000);
  });

  it('sesi berjalan dihitung sampai sekarang dikurangi jeda', () => {
    const running = session({ ended_at: null, active_seconds: 0, paused_seconds: 60 });
    expect(sessionSeconds(running, new Date(at('2026-12-07', '09:10')))).toBe(540);
  });
});

describe('groupTimeLog', () => {
  const now = new Date(at('2026-12-07', '22:00'));

  it('mengelompokkan per hari lokal (terbaru dulu) dengan total harian', () => {
    const a = session({
      started_at: at('2026-12-07', '13:00'),
      ended_at: at('2026-12-07', '13:30'),
      active_seconds: 1800,
    });
    const b = session({
      started_at: at('2026-12-07', '08:00'),
      ended_at: at('2026-12-07', '09:00'),
      active_seconds: 3600,
    });
    const c = session({
      started_at: at('2026-12-06', '20:00'),
      ended_at: at('2026-12-06', '21:00'),
      active_seconds: 3000,
    });
    const days = groupTimeLog([b, c, a], JKT, now);
    expect(days.map((d) => d.day)).toEqual(['2026-12-07', '2026-12-06']);
    expect(days[0]?.entries.map((e) => e.id)).toEqual([a.id, b.id]);
    expect(days[0]?.seconds).toBe(5400);
    expect(days[1]?.seconds).toBe(3000);
  });

  it('memakai batas hari pengguna: jam 02:00 masih termasuk hari sebelumnya', () => {
    const late = session({
      started_at: at('2026-12-07', '02:00'),
      ended_at: at('2026-12-07', '03:00'),
    });
    expect(groupTimeLog([late], JKT, now)[0]?.day).toBe('2026-12-06');
  });

  it('melewati sesi terhapus dan sesi yang masih berjalan', () => {
    const deleted = session({ deleted_at: at('2026-12-07', '12:00') });
    const running = session({ ended_at: null });
    expect(groupTimeLog([deleted, running], JKT, now)).toEqual([]);
  });

  it('membatasi jumlah hari', () => {
    const list = ['2026-12-07', '2026-12-06', '2026-12-05'].map((d) =>
      session({ started_at: at(d, '09:00'), ended_at: at(d, '10:00') }),
    );
    expect(groupTimeLog(list, JKT, now, 2).map((d) => d.day)).toEqual(['2026-12-07', '2026-12-06']);
  });
});

describe('secondsByCard', () => {
  it('menjumlahkan waktu per kartu termasuk sesi yang sedang berjalan', () => {
    const now = new Date(at('2026-12-07', '11:10'));
    const totals = secondsByCard(
      [
        session({ card_id: 'k1', active_seconds: 600 }),
        session({ card_id: 'k1', active_seconds: 300 }),
        session({ card_id: 'k2', deleted_at: at('2026-12-07', '12:00') }),
        session({ card_id: null }),
        session({ card_id: 'k3', started_at: at('2026-12-07', '11:00'), ended_at: null }),
      ],
      now,
    );
    expect(totals.get('k1')).toBe(900);
    expect(totals.has('k2')).toBe(false);
    expect(totals.get('k3')).toBe(600);
  });
});

describe('editSessionPatch', () => {
  const now = new Date(at('2026-12-07', '22:00'));

  it('menghitung ulang waktu aktif dari jam baru (jeda & idle dibuang tetap dikurangi)', () => {
    const s = session({ paused_seconds: 300, idle_seconds: 120, idle_kept_seconds: 20 });
    const result = editSessionPatch(s, {
      startedAt: new Date(at('2026-12-07', '09:00')),
      endedAt: new Date(at('2026-12-07', '11:00')),
      now,
    });
    expect(result).toEqual({
      ok: true,
      patch: {
        started_at: at('2026-12-07', '09:00'),
        ended_at: at('2026-12-07', '11:00'),
        paused_seconds: 300,
        active_seconds: 7200 - 300 - 100,
      },
    });
  });

  it('jeda yang lebih panjang dari durasi baru dipangkas agar aktif tidak negatif', () => {
    const s = session({ paused_seconds: 5000 });
    const result = editSessionPatch(s, {
      startedAt: new Date(at('2026-12-07', '09:00')),
      endedAt: new Date(at('2026-12-07', '09:30')),
      now,
    });
    expect(result.ok && result.patch).toMatchObject({ paused_seconds: 1800, active_seconds: 0 });
  });

  it('menolak jam selesai sebelum/sama dengan mulai, di masa depan, atau lebih dari 24 jam', () => {
    const s = session();
    const edit = (start: string, end: string) =>
      editSessionPatch(s, { startedAt: new Date(start), endedAt: new Date(end), now });
    expect(edit(at('2026-12-07', '10:00'), at('2026-12-07', '10:00'))).toEqual({
      ok: false,
      error: 'order',
    });
    expect(edit(at('2026-12-07', '21:00'), at('2026-12-07', '23:00'))).toEqual({
      ok: false,
      error: 'future',
    });
    expect(edit(at('2026-12-05', '20:00'), at('2026-12-06', '21:00'))).toEqual({
      ok: false,
      error: 'too_long',
    });
  });
});
