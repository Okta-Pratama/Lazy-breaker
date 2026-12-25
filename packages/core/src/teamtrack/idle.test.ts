import { describe, expect, it } from 'vitest';
import { activeSeconds } from '../productivity/session';
import { idleSince, resolveIdle, clampIdleMinutes } from './idle';

const base = {
  started_at: '2026-12-10T08:00:00.000Z',
  ended_at: null,
  paused_seconds: 0,
  idle_seconds: 0,
  idle_kept_seconds: 0,
};

describe('idleSince', () => {
  it('belum melewati batas → null', () => {
    expect(
      idleSince({
        lastInputAt: '2026-12-10T08:10:00.000Z',
        now: '2026-12-10T08:14:59.000Z',
        idleMinutes: 5,
      }),
    ).toBeNull();
  });

  it('melewati batas → idle dihitung sejak input terakhir, bukan sejak batas tercapai', () => {
    expect(
      idleSince({
        lastInputAt: '2026-12-10T08:10:00.000Z',
        now: '2026-12-10T08:15:00.000Z',
        idleMinutes: 5,
      }),
    ).toEqual(new Date('2026-12-10T08:10:00.000Z'));
  });

  it('input terakhir sebelum sesi mulai → idle dihitung dari mulai sesi', () => {
    expect(
      idleSince({
        lastInputAt: '2026-12-10T07:00:00.000Z',
        now: '2026-12-10T08:30:00.000Z',
        idleMinutes: 5,
        startedAt: base.started_at,
      }),
    ).toEqual(new Date(base.started_at));
  });
});

describe('resolveIdle', () => {
  const idleFrom = '2026-12-10T09:00:00.000Z';
  const returnedAt = '2026-12-10T09:20:00.000Z';

  it('"Buang, lanjut kerja" menambah idle_seconds saja', () => {
    expect(resolveIdle(base, { idleFrom, returnedAt, choice: 'discard_continue' })).toEqual({
      idle_seconds: 1200,
      idle_kept_seconds: 0,
    });
  });

  it('"Tetap hitung" menambah idle_seconds dan idle_kept_seconds sama besar', () => {
    expect(
      resolveIdle(
        { ...base, idle_seconds: 60, idle_kept_seconds: 30 },
        { idleFrom, returnedAt, choice: 'keep' },
      ),
    ).toEqual({ idle_seconds: 1260, idle_kept_seconds: 1230 });
  });

  it('"Buang dan hentikan" mengakhiri sesi di input terakhir', () => {
    expect(resolveIdle(base, { idleFrom, returnedAt, choice: 'discard_stop' })).toEqual({
      ended_at: idleFrom,
    });
  });

  it('waktu aktif: buang mengurangi, tetap hitung tidak', () => {
    const now = '2026-12-10T09:30:00.000Z'; // 90 menit berjalan
    const discarded = {
      ...base,
      ...resolveIdle(base, { idleFrom, returnedAt, choice: 'discard_continue' }),
    };
    const kept = { ...base, ...resolveIdle(base, { idleFrom, returnedAt, choice: 'keep' }) };
    expect(activeSeconds(discarded, now)).toBe(90 * 60 - 1200);
    expect(activeSeconds(kept, now)).toBe(90 * 60);
  });

  it('istirahat di tengah diam tidak ikut dibuang: waktunya memang sudah tidak dihitung', () => {
    expect(
      resolveIdle(base, {
        idleFrom,
        returnedAt,
        breakSeconds: 300,
        choice: 'discard_continue',
      }),
    ).toEqual({ idle_seconds: 900, idle_kept_seconds: 0 });
  });

  it('kembali sebelum idle mulai (jam mundur) → tanpa perubahan', () => {
    expect(
      resolveIdle(base, { idleFrom: returnedAt, returnedAt: idleFrom, choice: 'keep' }),
    ).toEqual({ idle_seconds: 0, idle_kept_seconds: 0 });
  });
});

describe('clampIdleMinutes', () => {
  it('default 5, batas 1–30, dibulatkan', () => {
    expect(clampIdleMinutes(undefined)).toBe(5);
    expect(clampIdleMinutes('x')).toBe(5);
    expect(clampIdleMinutes(0)).toBe(1);
    expect(clampIdleMinutes(99)).toBe(30);
    expect(clampIdleMinutes(7.6)).toBe(8);
  });
});
