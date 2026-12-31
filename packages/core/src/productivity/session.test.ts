import { describe, expect, it } from 'vitest';
import {
  activeSeconds,
  breakSecondsBetween,
  capManualSeconds,
  checkLongSession,
  elapsedSeconds,
  finishSessionPatch,
  pausedSecondsAt,
  pomodoroState,
  pomodoroTurns,
  validateManualEntry,
} from './session';

const t = (hhmm: string, day = '2026-12-07') => new Date(`${day}T${hhmm}:00Z`);
const POMO = { focus: 25, shortBreak: 5, longBreak: 15, every: 4 };

describe('durasi & jeda', () => {
  it('durasi dari started_at ke ended_at, atau ke sekarang bila masih berjalan', () => {
    expect(elapsedSeconds({ started_at: t('08:00'), ended_at: t('09:30') }, t('23:00'))).toBe(5400);
    expect(elapsedSeconds({ started_at: t('08:00'), ended_at: null }, t('08:10'))).toBe(600);
  });

  it('jam perangkat mundur tidak menghasilkan durasi negatif', () => {
    expect(elapsedSeconds({ started_at: t('08:00'), ended_at: null }, t('07:00'))).toBe(0);
  });

  it('jeda berjalan ditambahkan ke paused_seconds tersimpan', () => {
    expect(pausedSecondsAt(120, null, t('08:30'))).toBe(120);
    expect(pausedSecondsAt(120, t('08:25'), t('08:30'))).toBe(420);
    expect(pausedSecondsAt(0, t('08:35'), t('08:30'))).toBe(0);
  });

  it('active = durasi − jeda − idle yang dibuang', () => {
    expect(
      activeSeconds(
        {
          started_at: t('08:00'),
          ended_at: t('09:00'),
          paused_seconds: 600,
          idle_seconds: 720,
          idle_kept_seconds: 120,
        },
        t('23:00'),
      ),
    ).toBe(3600 - 600 - 600);
  });

  it('active tidak pernah negatif dan memakai `now` bila belum selesai', () => {
    expect(
      activeSeconds(
        {
          started_at: t('08:00'),
          ended_at: null,
          paused_seconds: 9999,
          idle_seconds: 0,
          idle_kept_seconds: 0,
        },
        t('08:10'),
      ),
    ).toBe(0);
    expect(
      activeSeconds(
        {
          started_at: t('08:00'),
          ended_at: null,
          paused_seconds: 60,
          idle_seconds: 0,
          idle_kept_seconds: 0,
        },
        t('08:10'),
      ),
    ).toBe(540);
  });
});

describe('pengaman lupa matikan (maxSessionHours)', () => {
  const base = { started_at: t('08:00'), lastInteractionAt: t('09:00'), maxSessionHours: 4 };

  it('di bawah batas → ok', () => {
    expect(checkLongSession({ ...base, now: t('11:59') })).toEqual({ state: 'ok' });
  });

  it('lewat batas → tanya "Masih jalan?" dengan tenggat 1 jam', () => {
    expect(checkLongSession({ ...base, now: t('12:00') })).toEqual({
      state: 'ask',
      stopAt: t('13:00'),
    });
  });

  it('1 jam tanpa jawaban → berhenti di interaksi terakhir', () => {
    expect(checkLongSession({ ...base, now: t('13:00') })).toEqual({
      state: 'stop',
      endedAt: t('09:00'),
    });
  });

  it('interaksi terakhir sebelum mulai / sesudah sekarang dijepit', () => {
    expect(checkLongSession({ ...base, lastInteractionAt: t('07:00'), now: t('14:00') })).toEqual({
      state: 'stop',
      // Server menolak sesi yang berakhir tepat di detik mulainya.
      endedAt: new Date(t('08:00').getTime() + 1000),
    });
    expect(checkLongSession({ ...base, lastInteractionAt: t('20:00'), now: t('14:00') })).toEqual({
      state: 'stop',
      endedAt: t('14:00'),
    });
  });

  it('jawaban "masih jalan" menggeser hitungan dari waktu konfirmasi', () => {
    expect(checkLongSession({ ...base, confirmedAt: t('12:10'), now: t('15:00') })).toEqual({
      state: 'ok',
    });
    expect(checkLongSession({ ...base, confirmedAt: t('12:10'), now: t('16:10') })).toEqual({
      state: 'ask',
      stopAt: t('17:10'),
    });
  });
});

describe('giliran fokus dan istirahat, untuk pengingatnya', () => {
  const session = { started_at: t('08:00'), paused_seconds: 0 };
  const clock = (turns: ReturnType<typeof pomodoroTurns>) =>
    turns.map((x) => `${x.at.toISOString().slice(11, 16)} ${x.phase} ${String(x.minutes)}`);

  it('bergantian sejak mulai, istirahat panjang setelah fokus keempat', () => {
    expect(clock(pomodoroTurns(session, POMO, 2.5))).toEqual([
      '08:25 shortBreak 5',
      '08:30 focus 25',
      '08:55 shortBreak 5',
      '09:00 focus 25',
      '09:25 shortBreak 5',
      '09:30 focus 25',
      '09:55 longBreak 15',
      '10:10 focus 25',
    ]);
  });

  it('jeda menggeser semua giliran', () => {
    expect(clock(pomodoroTurns({ ...session, paused_seconds: 600 }, POMO, 0.7))).toEqual([
      '08:35 shortBreak 5',
      '08:40 focus 25',
    ]);
  });

  it('cocok dengan fase yang tampil di layar', () => {
    for (const turn of pomodoroTurns(session, POMO, 5)) {
      const running = (turn.at.getTime() - session.started_at.getTime()) / 1000;
      expect(pomodoroState(running, POMO)).toMatchObject({
        phase: turn.phase,
        startSeconds: running,
        remainingSeconds: turn.minutes * 60,
      });
      // Tetap sama sampai fasenya berganti.
      expect(pomodoroState(running + turn.minutes * 60 - 1, POMO).startSeconds).toBe(running);
    }
  });
});

describe('pomodoro 25/5, istirahat panjang 15 setiap 4 siklus', () => {
  it('fokus pertama', () => {
    expect(pomodoroState(0, POMO)).toEqual({
      phase: 'focus',
      cycle: 1,
      startSeconds: 0,
      remainingSeconds: 1500,
      focusSeconds: 0,
      breakSeconds: 0,
    });
    expect(pomodoroState(600, POMO)).toMatchObject({
      phase: 'focus',
      remainingSeconds: 900,
      focusSeconds: 600,
    });
  });

  it('istirahat pendek setelah fokus', () => {
    expect(pomodoroState(1500, POMO)).toMatchObject({
      phase: 'shortBreak',
      cycle: 1,
      remainingSeconds: 300,
      focusSeconds: 1500,
      breakSeconds: 0,
    });
    expect(pomodoroState(1800, POMO)).toMatchObject({
      phase: 'focus',
      cycle: 2,
      breakSeconds: 300,
    });
  });

  it('siklus ke-4 diikuti istirahat panjang, lalu mulai lagi dari siklus 5', () => {
    const fourth = 3 * 1800 + 1500;
    expect(pomodoroState(fourth, POMO)).toMatchObject({
      phase: 'longBreak',
      cycle: 4,
      remainingSeconds: 900,
      focusSeconds: 4 * 1500,
      breakSeconds: 3 * 300,
    });
    expect(pomodoroState(fourth + 900, POMO)).toMatchObject({
      phase: 'focus',
      cycle: 5,
      focusSeconds: 6000,
      breakSeconds: 900 + 900,
    });
  });

  it('istirahat tidak dihitung produktif', () => {
    const s = pomodoroState(2 * 3600, POMO);
    expect(s.focusSeconds + s.breakSeconds).toBe(7200);
    expect(s.breakSeconds).toBeGreaterThan(0);
  });
});

describe('istirahat di dalam rentang diam', () => {
  const session = { started_at: t('08:00'), ended_at: null, paused_seconds: 0 };

  it('hanya bagian yang memang istirahat', () => {
    // Fokus 08.00–08.25, istirahat 08.25–08.30.
    expect(breakSecondsBetween(session, t('08:20'), t('08:31'), POMO)).toBe(300);
    expect(breakSecondsBetween(session, t('08:20'), t('08:27'), POMO)).toBe(120);
    expect(breakSecondsBetween(session, t('08:05'), t('08:20'), POMO)).toBe(0);
  });

  it('jeda sebelumnya menggeser istirahatnya', () => {
    const paused = { ...session, paused_seconds: 600 };
    expect(breakSecondsBetween(paused, t('08:20'), t('08:31'), POMO)).toBe(0);
    expect(breakSecondsBetween(paused, t('08:30'), t('08:41'), POMO)).toBe(300);
  });
});

describe('catat manual', () => {
  const now = t('20:00');
  it('valid', () => {
    expect(validateManualEntry({ startedAt: t('06:00'), durationMinutes: 45, now })).toEqual({
      ok: true,
    });
  });
  it('durasi harus 1–720 menit', () => {
    expect(validateManualEntry({ startedAt: t('06:00'), durationMinutes: 0, now })).toEqual({
      ok: false,
      error: 'duration',
    });
    expect(validateManualEntry({ startedAt: t('06:00'), durationMinutes: 721, now })).toEqual({
      ok: false,
      error: 'duration',
    });
  });
  it('tidak boleh berakhir di masa depan', () => {
    expect(validateManualEntry({ startedAt: t('19:30'), durationMinutes: 45, now })).toEqual({
      ok: false,
      error: 'future',
    });
  });
  it('tidak boleh lebih lama dari 30 hari lalu', () => {
    expect(
      validateManualEntry({ startedAt: t('06:00', '2026-11-01'), durationMinutes: 30, now }),
    ).toEqual({ ok: false, error: 'too_old' });
  });
});

describe('batas menit manual untuk kuota', () => {
  it('menit manual dijepit, menit non-manual utuh', () => {
    expect(capManualSeconds({ manualSeconds: 200 * 60, otherSeconds: 60 * 60 }, 120)).toBe(
      180 * 60,
    );
    expect(capManualSeconds({ manualSeconds: 30 * 60, otherSeconds: 0 }, 120)).toBe(30 * 60);
  });
});

describe('finishSessionPatch', () => {
  const base = {
    started_at: '2026-12-07T08:00:00.000Z',
    ended_at: null,
    paused_seconds: 300,
    idle_seconds: 0,
    idle_kept_seconds: 0,
  };
  const end = new Date('2026-12-07T09:00:00.000Z');

  it('timer: jeda tersimpan + jeda berjalan, aktif = durasi − jeda', () => {
    expect(
      finishSessionPatch(base, { endedAt: end, pausedAt: new Date('2026-12-07T08:50:00.000Z') }),
    ).toEqual({
      ended_at: end.toISOString(),
      paused_seconds: 300 + 600,
      active_seconds: 3600 - 900,
    });
  });

  it('pomodoro: istirahat masuk jeda', () => {
    // 60 menit − 5 menit jeda = 55 menit berjalan = 25 fokus + 5 istirahat + 25 fokus.
    expect(
      finishSessionPatch(base, {
        endedAt: end,
        pausedAt: null,
        pomodoro: { focus: 25, shortBreak: 5, longBreak: 15, every: 4 },
      }),
    ).toEqual({ ended_at: end.toISOString(), paused_seconds: 300 + 300, active_seconds: 3000 });
  });

  it('berhenti sebelum mulai (jam mundur) → 0 detik', () => {
    expect(
      finishSessionPatch(base, { endedAt: new Date('2026-12-07T07:00:00.000Z'), pausedAt: null }),
    ).toMatchObject({ active_seconds: 0 });
  });
});
