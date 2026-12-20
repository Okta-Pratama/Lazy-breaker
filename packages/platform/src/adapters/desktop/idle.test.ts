import { describe, expect, it, vi } from 'vitest';
import type { ActivityEvent, IdlePort } from '../../ports';
import { createDesktopIdle } from './idle';

function fallback(last = 1_000): IdlePort & { emit: (e: ActivityEvent) => void } {
  const listeners = new Set<(e: ActivityEvent) => void>();
  return {
    getIdleSeconds: () => Promise.resolve(0),
    lastInputAt: () => Promise.resolve(last),
    onActivity(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emit: (e) => listeners.forEach((l) => l(e)),
  };
}

function timers() {
  let tick: (() => void) | null = null;
  const clear = vi.fn();
  return {
    setInterval: (fn: () => void) => {
      tick = fn;
      return 1;
    },
    clearInterval: clear,
    run: () => tick?.(),
    clear,
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createDesktopIdle', () => {
  it('idle dihitung dari input seluruh Windows', async () => {
    const call = vi.fn(() => Promise.resolve(40_000));
    const idle = createDesktopIdle(fallback(), { call, now: () => 100_000 });
    expect(await idle.lastInputAt()).toBe(40_000);
    expect(await idle.getIdleSeconds()).toBe(60);
  });

  it('native tidak menjawab → memakai adapter web', async () => {
    const call = vi.fn(() => Promise.resolve(null));
    const idle = createDesktopIdle(fallback(7_000), { call, now: () => 10_000 });
    expect(await idle.lastInputAt()).toBe(7_000);
    expect(await idle.getIdleSeconds()).toBe(3);
  });

  it('native gagal (bukan Windows) → memakai adapter web', async () => {
    const call = vi.fn(() => Promise.reject(new Error('tidak ada perintah')));
    const idle = createDesktopIdle(fallback(7_000), { call, now: () => 10_000 });
    expect(await idle.lastInputAt()).toBe(7_000);
  });

  it('input baru di aplikasi lain diteruskan sebagai aktivitas', async () => {
    const values = [1_000, 1_000, 5_000];
    const call = vi.fn(() => Promise.resolve(values.shift() ?? 5_000));
    const t = timers();
    const idle = createDesktopIdle(fallback(), { call, ...t });
    const events: ActivityEvent[] = [];
    const stop = idle.onActivity((e) => events.push(e));
    for (let i = 0; i < 3; i++) {
      t.run();
      await flush();
    }
    expect(events).toEqual([{ at: 5_000, previous: 1_000 }]);
    stop();
    expect(t.clear).toHaveBeenCalledTimes(1);
  });

  it('input di jendela aplikasi juga tetap diteruskan', () => {
    const base = fallback();
    const t = timers();
    const idle = createDesktopIdle(base, { call: () => Promise.resolve(null), ...t });
    const events: ActivityEvent[] = [];
    idle.onActivity((e) => events.push(e));
    base.emit({ at: 2, previous: 1 });
    expect(events).toEqual([{ at: 2, previous: 1 }]);
  });
});
