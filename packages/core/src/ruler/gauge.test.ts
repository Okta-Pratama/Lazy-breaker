import { describe, expect, it } from 'vitest';
import { gauge } from './gauge';

const count = (ticks: readonly string[], kind: string) => ticks.filter((x) => x === kind).length;

describe('gauge', () => {
  it('garis tegas sebanding dengan yang terpakai, sisanya pudar', () => {
    // 1 jam 58 menit dari 3 jam.
    const g = gauge(118, 180, 28);
    expect(g.ticks).toHaveLength(28);
    expect(count(g.ticks, 'on')).toBe(18);
    expect(count(g.ticks, 'off')).toBe(10);
    expect(g.limitIndex).toBeNull();
  });

  it('lewat batas: tiap garis tetap mewakili jumlah yang sama, kelebihannya merah', () => {
    // 142 dari 110 menit → 28 garis untuk 142 menit, batasnya setelah garis ke-22.
    const g = gauge(142, 110, 28);
    expect(count(g.ticks, 'on')).toBe(22);
    expect(count(g.ticks, 'over')).toBe(6);
    expect(count(g.ticks, 'off')).toBe(0);
    expect(g.limitIndex).toBe(22);
  });

  it('yang sedikit tetap terlihat, yang hampir penuh tidak ditampilkan penuh', () => {
    expect(count(gauge(1, 1000, 28).ticks, 'on')).toBe(1);
    expect(count(gauge(999, 1000, 28).ticks, 'off')).toBe(1);
  });

  it('kelebihan sekecil apa pun tetap terlihat', () => {
    const g = gauge(1001, 1000, 28);
    expect(count(g.ticks, 'over')).toBe(1);
    expect(g.limitIndex).toBe(27);
  });

  it('pas di batas = penuh tanpa merah', () => {
    const g = gauge(180, 180, 28);
    expect(count(g.ticks, 'on')).toBe(28);
    expect(g.limitIndex).toBeNull();
  });

  it('belum ada batas: kosong bila belum terpakai, merah semua bila sudah', () => {
    expect(count(gauge(0, 0, 28).ticks, 'off')).toBe(28);
    expect(count(gauge(5, 0, 28).ticks, 'over')).toBe(28);
    expect(gauge(5, 0, 28).limitIndex).toBe(0);
  });

  it('angka negatif atau bukan angka dianggap nol', () => {
    expect(count(gauge(-20, 100, 10).ticks, 'off')).toBe(10);
    expect(count(gauge(Number.NaN, 100, 10).ticks, 'off')).toBe(10);
  });
});
