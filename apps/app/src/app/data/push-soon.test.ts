import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CALM_MS, createPushSoon, LONGEST_MS } from './push-soon';

describe('createPushSoon', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('beberapa perubahan beruntun jadi satu kiriman, sesaat setelah yang terakhir', () => {
    const send = vi.fn();
    const soon = createPushSoon(send);
    soon.changed();
    vi.advanceTimersByTime(CALM_MS - 1);
    soon.changed();
    vi.advanceTimersByTime(CALM_MS - 1);
    expect(send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(send).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(LONGEST_MS * 2);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('mengetik terus-menerus tetap terkirim paling lambat sesuai batas', () => {
    const send = vi.fn();
    const soon = createPushSoon(send);
    for (let t = 0; t < LONGEST_MS; t += 500) {
      soon.changed();
      vi.advanceTimersByTime(500);
    }
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('flush mengirim saat itu juga, dan diam bila tidak ada perubahan', () => {
    const send = vi.fn();
    const soon = createPushSoon(send);
    soon.flush();
    expect(send).not.toHaveBeenCalled();
    soon.changed();
    soon.flush();
    expect(send).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(LONGEST_MS * 2);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('stop membatalkan yang ditunggu', () => {
    const send = vi.fn();
    const soon = createPushSoon(send);
    soon.changed();
    soon.stop();
    vi.advanceTimersByTime(LONGEST_MS * 2);
    soon.flush();
    expect(send).not.toHaveBeenCalled();
  });
});
