import { describe, expect, it } from 'vitest';
import {
  readingSessionResult,
  reduceReadingSession,
  startReadingSession,
  type ReadingSessionEvent,
  type ReadingSessionState,
} from './reading-session';

const T0 = Date.UTC(2026, 11, 6, 8, 0, 0);
const sec = (s: number) => T0 + s * 1000;
const min = (m: number) => sec(m * 60);

const rules = { idlePauseMinutes: 3, backgroundEndSeconds: 60, idleEndMinutes: 30, minSeconds: 60 };

function run(events: ReadingSessionEvent[]): ReadingSessionState {
  return events.reduce(
    (state, event) => reduceReadingSession(state, event, rules),
    startReadingSession(T0),
  );
}

describe('reading session — jeda karena tidak ada aktivitas', () => {
  it('tetap berjalan sebelum 3 menit tanpa aktivitas', () => {
    const state = run([{ type: 'tick', at: sec(179) }]);
    expect(state.status).toBe('running');
  });

  it('jeda tepat di menit ke-3, dihitung dari aktivitas terakhir (bukan saat tick datang)', () => {
    const state = run([{ type: 'tick', at: min(10) }]);
    expect(state.status).toBe('paused');
    expect(state.pausedAt).toBe(min(3));
  });

  it('lanjut otomatis saat ada aktivitas, waktu jeda dijumlahkan', () => {
    const state = run([
      { type: 'tick', at: min(5) },
      { type: 'activity', at: min(7) },
    ]);
    expect(state.status).toBe('running');
    expect(state.pausedSeconds).toBe(4 * 60);
  });

  it('aktivitas menunda jeda', () => {
    const state = run([
      { type: 'activity', at: min(2) },
      { type: 'tick', at: sec(4 * 60 + 59) },
    ]);
    expect(state.status).toBe('running');
  });

  it('jeda dan lanjut berulang', () => {
    const state = run([
      { type: 'tick', at: min(4) }, // jeda sejak 3:00
      { type: 'activity', at: min(5) }, // +2 menit jeda
      { type: 'tick', at: min(9) }, // jeda sejak 8:00
      { type: 'activity', at: min(10) }, // +2 menit jeda
      { type: 'close', at: min(12) },
    ]);
    expect(state.pausedSeconds).toBe(4 * 60);
    expect(readingSessionResult(state, rules)).toEqual({
      keep: true,
      startedAt: T0,
      endedAt: min(12),
      pausedSeconds: 240,
      activeSeconds: 480,
    });
  });

  it('jeda terlalu lama (≥ 30 menit) mengakhiri sesi di awal jeda', () => {
    const state = run([{ type: 'tick', at: min(40) }]);
    expect(state.status).toBe('ended');
    expect(state.endedAt).toBe(min(3));
  });
});

describe('reading session — latar belakang', () => {
  it('kembali ≤ 60 detik → lanjut, waktu di latar dihitung jeda', () => {
    const state = run([
      { type: 'hidden', at: min(2) },
      { type: 'visible', at: sec(120 + 60) },
    ]);
    expect(state.status).toBe('running');
    expect(state.pausedSeconds).toBe(60);
  });

  it('kembali setelah lebih dari 60 detik → sesi berakhir saat aplikasi ditinggalkan', () => {
    const state = run([
      { type: 'hidden', at: min(2) },
      { type: 'visible', at: sec(120 + 61) },
    ]);
    expect(state.status).toBe('ended');
    expect(state.endedAt).toBe(min(2));
  });

  it('tick saat di latar lebih dari 60 detik juga mengakhiri sesi', () => {
    const state = run([
      { type: 'hidden', at: min(2) },
      { type: 'tick', at: min(4) },
    ]);
    expect(state.status).toBe('ended');
    expect(state.endedAt).toBe(min(2));
  });

  it('masuk latar saat sedang jeda: berakhir di awal jeda jika tidak kembali', () => {
    const state = run([
      { type: 'tick', at: min(4) }, // jeda sejak 3:00
      { type: 'hidden', at: min(5) },
      { type: 'visible', at: min(10) },
    ]);
    expect(state.status).toBe('ended');
    expect(state.endedAt).toBe(min(3));
  });

  it('aktivitas yang terlambat datang saat di latar diabaikan', () => {
    const state = run([
      { type: 'hidden', at: min(2) },
      { type: 'activity', at: sec(130) },
    ]);
    // Di latar = jeda; aktivitas tidak boleh melanjutkannya.
    expect(state.status).toBe('paused');
    expect(state.hiddenAt).toBe(min(2));
  });
});

describe('reading session — menutup reader', () => {
  it('menutup saat berjalan → berakhir sekarang', () => {
    const state = run([
      { type: 'activity', at: min(2) },
      { type: 'close', at: sec(150) },
    ]);
    expect(state.endedAt).toBe(sec(150));
  });

  it('menutup saat jeda → berakhir di awal jeda, ekor jeda tidak dihitung', () => {
    const state = run([
      { type: 'tick', at: min(5) },
      { type: 'close', at: min(8) },
    ]);
    expect(state.endedAt).toBe(min(3));
    expect(readingSessionResult(state, rules)).toMatchObject({
      activeSeconds: 180,
      pausedSeconds: 0,
    });
  });

  it('event setelah berakhir diabaikan', () => {
    const ended = run([{ type: 'close', at: min(2) }]);
    expect(reduceReadingSession(ended, { type: 'activity', at: min(3) }, rules)).toBe(ended);
  });
});

describe('readingSessionResult', () => {
  it('sesi di bawah 60 detik aktif dibuang', () => {
    const state = run([{ type: 'close', at: sec(59) }]);
    expect(readingSessionResult(state, rules)).toEqual({ keep: false });
  });

  it('tepat 60 detik disimpan', () => {
    const state = run([{ type: 'close', at: sec(60) }]);
    expect(readingSessionResult(state, rules)).toMatchObject({ keep: true, activeSeconds: 60 });
  });

  it('sesi yang belum berakhir belum punya hasil', () => {
    expect(() => readingSessionResult(run([]), rules)).toThrow();
  });
});
