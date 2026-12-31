import { describe, expect, it } from 'vitest';
import { plantScale } from './plant';

const day = (counted: number, met = false) => ({ counted, met });

describe('plantScale', () => {
  it('tinggi tanaman sebanding dengan menitnya, dan yang paling tinggi mengisi tempatnya', () => {
    expect(plantScale([day(60), day(130, true), day(0)], 120).heights).toEqual([60 / 130, 1, 0]);
  });

  it('garis target memakai skala yang sama, juga saat semua hari di bawahnya', () => {
    expect(plantScale([day(60)], 120)).toEqual({ heights: [0.5], target: 1 });
    expect(plantScale([day(240, true)], 120).target).toBe(0.5);
  });

  it('yang fokus sebentar tetap tumbuh sedikit, jadi tidak terlihat seperti hari kosong', () => {
    expect(plantScale([day(1), day(0)], 180).heights).toEqual([0.08, 0]);
  });

  it('tunas tidak sampai ke garis target yang belum tercapai', () => {
    const { heights, target } = plantScale([day(5), day(900, true)], 15);
    expect(heights[0]).toBeLessThan(target ?? 0);
  });

  it('tanpa target tidak ada garisnya, dan minggu kosong tidak membagi dengan nol', () => {
    expect(plantScale([day(0), day(0)], 0)).toEqual({ heights: [0, 0], target: null });
  });
});
