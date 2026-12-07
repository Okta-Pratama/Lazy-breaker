import { describe, expect, it } from 'vitest';
import { slugFromName } from './activity-types';

describe('slugFromName', () => {
  it('huruf kecil, tanpa aksen, spasi jadi tanda hubung', () => {
    expect(slugFromName('Bahasa Inggris', [])).toBe('bahasa-inggris');
    expect(slugFromName('  Désain   UI/UX! ', [])).toBe('desain-ui-ux');
  });
  it('unik terhadap slug yang sudah ada', () => {
    expect(slugFromName('Ngoding', ['ngoding'])).toBe('ngoding-2');
    expect(slugFromName('Ngoding', ['ngoding', 'ngoding-2'])).toBe('ngoding-3');
  });
  it('nama tanpa huruf latin / terlalu pendek tetap menghasilkan slug valid', () => {
    expect(slugFromName('مراجعة', [])).toMatch(/^[a-z0-9-]{2,40}$/);
    expect(slugFromName('A', [])).toMatch(/^[a-z0-9-]{2,40}$/);
  });
  it('dipotong maksimal 40 karakter termasuk akhiran', () => {
    const slug = slugFromName('x'.repeat(60), ['x'.repeat(40)]);
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith('-2')).toBe(true);
  });
});
