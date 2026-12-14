import { describe, expect, it } from 'vitest';
import type { ActivityEvent } from '../../ports';
import { createWebIdle } from './idle';

function setup(start = 1_000_000) {
  let now = start;
  const target = new EventTarget();
  const idle = createWebIdle({ now: () => now, target, documentTarget: target });
  return {
    idle,
    target,
    advance(ms: number) {
      now += ms;
    },
    fire(type: string) {
      target.dispatchEvent(new Event(type));
    },
  };
}

describe('IdlePort web', () => {
  it('input keyboard/mouse/scroll/sentuh memperbarui waktu input terakhir', async () => {
    const t = setup();
    t.advance(60_000);
    expect(await t.idle.getIdleSeconds()).toBe(60);
    for (const type of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchstart', 'scroll']) {
      t.advance(5_000);
      t.fire(type);
      expect(await t.idle.getIdleSeconds()).toBe(0);
    }
    expect(await t.idle.lastInputAt()).toBe(1_000_000 + 60_000 + 30_000);
  });

  it('onActivity menerima input sebelumnya (jeda panjang terlihat) dan bisa dihentikan', () => {
    const t = setup();
    const events: ActivityEvent[] = [];
    const stop = t.idle.onActivity((e) => events.push(e));
    t.advance(10 * 60_000);
    t.fire('keydown');
    expect(events).toEqual([{ at: 1_600_000, previous: 1_000_000 }]);
    stop();
    t.advance(1_000);
    t.fire('keydown');
    expect(events).toHaveLength(1);
  });

  it('gerakan mouse beruntun dibatasi: listener dipanggil paling sering sekali per detik', () => {
    const t = setup();
    const events: ActivityEvent[] = [];
    t.idle.onActivity((e) => events.push(e));
    t.advance(2_000);
    t.fire('pointermove');
    for (let i = 0; i < 10; i += 1) {
      t.advance(50);
      t.fire('pointermove');
    }
    expect(events).toHaveLength(1);
    t.advance(1_000);
    t.fire('pointermove');
    expect(events).toHaveLength(2);
  });

  it('tab kembali terlihat dihitung sebagai input; saat tersembunyi tidak', async () => {
    const t = setup();
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    t.advance(1_000);
    t.fire('visibilitychange');
    expect(await t.idle.lastInputAt()).toBe(1_000_000);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    t.advance(1_000);
    t.fire('visibilitychange');
    expect(await t.idle.lastInputAt()).toBe(1_002_000);
  });
});
