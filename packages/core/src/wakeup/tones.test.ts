import { describe, expect, it } from 'vitest';
import { toneLoop, TONE_SOUNDS } from './tones';

const RATE = 8_000;

describe('toneLoop', () => {
  it.each([
    ['builtin:loud_1', 1],
    ['builtin:loud_2', 0.2],
    ['builtin:loud_3', 0.6],
    ['builtin:loud_4', 1],
    ['builtin:loud_5', 3],
  ])('%s: satu putaran %s detik, terdengar, dan tidak lewat batas', (sound, seconds) => {
    const loop = toneLoop(sound, RATE);
    expect(loop).toHaveLength(Math.floor(seconds * RATE));
    const peak = loop.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    expect(peak).toBeGreaterThan(0.5);
    expect(peak).toBeLessThanOrEqual(1);
    // Tepi putaran senyap supaya tidak ada bunyi "klik" saat diulang.
    expect(Math.abs(loop.at(0) ?? 1)).toBeLessThan(0.01);
    expect(Math.abs(loop.at(-1) ?? 1)).toBeLessThan(0.01);
  });

  it('kelima suara berbeda, dan suara yang tidak dikenal memakai sirene', () => {
    const sums = TONE_SOUNDS.map((s) => toneLoop(s, RATE).slice(0, 1_000).join());
    expect(new Set(sums).size).toBe(TONE_SOUNDS.length);
    expect(toneLoop('content://nada-lama', RATE)).toEqual(toneLoop('builtin:loud_1', RATE));
  });
});
