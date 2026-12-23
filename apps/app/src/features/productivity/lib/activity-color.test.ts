import { describe, expect, it } from 'vitest';
import { activityColor } from './activity-color';

describe('activityColor', () => {
  it('memetakan warna bawaan ke token redup, tanpa peduli huruf besar-kecil', () => {
    expect(activityColor('#2563EB')).toBe('var(--series-blue)');
    expect(activityColor('#64748b')).toBe('var(--series-neutral)');
  });

  it('tidak mengubah warna pilihan pengguna', () => {
    expect(activityColor('#123456')).toBe('#123456');
  });

  it('memakai abu bila jenis tidak punya warna', () => {
    expect(activityColor(null)).toBe('var(--series-neutral)');
  });
});
